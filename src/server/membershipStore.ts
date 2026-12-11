import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  CardLanguage,
  MembershipDraftInput,
  PersonalMembershipCardRecord,
  PublicMembershipCardRecord,
  buildPublicMembershipQrUrl,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  normalizeBloodGroupCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  sanitizeCardText,
  validateMembershipDraft
} from '../utils/membershipRules.ts';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer.ts';
import {
  CreateMembershipResult,
  MembershipRepository,
  MobileLookupResult,
  PHOTO_OBJECT_KEY_REGEX,
  PersonalUnlockResult,
  PublicLookupResult,
  SlidingWindowRateLimiter,
  StoredPhotoPayload,
  buildPhotoRouteUrl,
  generateCryptographicMembershipCode,
  hashClientIp,
  hashMobileNumberAsync,
  signPersonalAccessToken,
  verifyMobileNumberHash,
  verifyMobileNumberHashAsync,
  verifyPersonalAccessToken
} from './membershipSecurity.ts';
import { encryptMemberMobile } from './opsCrypto.ts';

export {
  generateCryptographicMembershipCode,
  SlidingWindowRateLimiter
};

interface StoredMembershipRow {
  membership_code: string;
  idempotency_key: string;
  full_name: string;
  mobile_number_hash: string;
  mobile_last4: string;
  mobile_number_encrypted?: string | null;
  date_of_birth: string;
  blood_group?: string | null;
  station_town: string;
  locality: string;
  ward_jurisdiction: string;
  residential_ward_number: number | null;
  address: string;
  card_language: string;
  photo_object_key: string;
  record_status: string;
  owner_firebase_uid: string | null;
  issued_at: string;
}

function normalizeLang(raw: string): CardLanguage {
  return raw === 'en' || raw === 'hi' ? raw : 'mr';
}

function toPublicRecord(
  row: Pick<
    StoredMembershipRow,
    | 'membership_code'
    | 'full_name'
    | 'blood_group'
    | 'station_town'
    | 'locality'
    | 'ward_jurisdiction'
    | 'residential_ward_number'
    | 'card_language'
    | 'photo_object_key'
    | 'issued_at'
    | 'owner_firebase_uid'
  >,
  publicOrigin: string
): PublicMembershipCardRecord {
  return {
    membershipCode: row.membership_code,
    fullName: row.full_name,
    bloodGroup: normalizeBloodGroupCode(row.blood_group),
    stationTown: row.station_town || row.locality,
    locality: row.locality,
    wardJurisdiction: row.ward_jurisdiction || 'VVCMC',
    residentialWardNumber: row.residential_ward_number ?? null,
    cardLanguage: normalizeLang(row.card_language),
    photoDataUrl: buildPhotoRouteUrl(row.photo_object_key),
    issuedAt: row.issued_at,
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membership_code),
    recordStatus: 'active',
    accessLevel: 'public',
    hasLinkedGoogleAccount: Boolean(row.owner_firebase_uid)
  };
}

function toPersonalRecord(
  row: StoredMembershipRow,
  publicOrigin: string
): PersonalMembershipCardRecord {
  return {
    membershipCode: row.membership_code,
    fullName: row.full_name,
    bloodGroup: normalizeBloodGroupCode(row.blood_group),
    stationTown: row.station_town || row.locality,
    locality: row.locality,
    wardJurisdiction: row.ward_jurisdiction || 'VVCMC',
    residentialWardNumber: row.residential_ward_number ?? null,
    dateOfBirth: row.date_of_birth,
    address: row.address,
    cardLanguage: normalizeLang(row.card_language),
    photoDataUrl: buildPhotoRouteUrl(row.photo_object_key),
    issuedAt: row.issued_at,
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membership_code),
    recordStatus: 'active',
    accessLevel: 'personal',
    hasLinkedGoogleAccount: Boolean(row.owner_firebase_uid)
  };
}

/**
 * Local SQLite implementation matching the exact same MembershipRepository contract
 * and public/personal security boundaries as PostgresMembershipStore.
 * Used for offline unit tests and local fallback when Cloud SQL env vars are absent.
 */
export class MembershipStore implements MembershipRepository {
  private readonly db: Database.Database;
  private readonly codeGenerator: () => string;

  constructor(options: { dbPath: string; codeGenerator?: () => string }) {
    if (options.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(options.dbPath), { recursive: true });
    }
    this.db = new Database(options.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = FULL');
    this.db.pragma('foreign_keys = ON');
    this.codeGenerator = options.codeGenerator || generateCryptographicMembershipCode;
    this.initializeSchema();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bva_member_photos_v3 (
        object_key TEXT PRIMARY KEY,
        mime_type TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bva_memberships_v3 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        membership_code TEXT NOT NULL UNIQUE,
        idempotency_key TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        mobile_number_hash TEXT NOT NULL,
        mobile_last4 TEXT NOT NULL,
        mobile_number_encrypted TEXT,
        date_of_birth TEXT NOT NULL,
        blood_group TEXT,
        station_town TEXT NOT NULL DEFAULT '',
        locality TEXT NOT NULL,
        ward_jurisdiction TEXT NOT NULL DEFAULT 'VVCMC',
        residential_ward_number INTEGER,
        address TEXT NOT NULL,
        card_language TEXT NOT NULL DEFAULT 'mr',
        photo_object_key TEXT NOT NULL REFERENCES bva_member_photos_v3(object_key),
        record_status TEXT NOT NULL DEFAULT 'active',
        consent_voluntary INTEGER NOT NULL CHECK (consent_voluntary = 1),
        consent_public_card INTEGER NOT NULL CHECK (consent_public_card = 1),
        owner_firebase_uid TEXT,
        created_ip_hash TEXT,
        issued_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_v3_code ON bva_memberships_v3(membership_code);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_v3_idem ON bva_memberships_v3(idempotency_key);
      CREATE INDEX IF NOT EXISTS idx_bva_v3_owner_uid ON bva_memberships_v3(owner_firebase_uid);
      CREATE INDEX IF NOT EXISTS idx_bva_v3_mobile_last4 ON bva_memberships_v3(mobile_last4, record_status);
    `);

    const cols = this.db
      .prepare<[], { name: string }>(`PRAGMA table_info(bva_memberships_v3)`)
      .all();
    if (!cols.some((c) => c.name === 'mobile_number_encrypted')) {
      this.db.exec(`ALTER TABLE bva_memberships_v3 ADD COLUMN mobile_number_encrypted TEXT`);
    }
    if (!cols.some((c) => c.name === 'blood_group')) {
      this.db.exec(`ALTER TABLE bva_memberships_v3 ADD COLUMN blood_group TEXT`);
    }
  }

  public async createMembership(params: {
    input: MembershipDraftInput;
    idempotencyKey: string;
    publicOrigin: string;
    clientIp?: string;
    ownerFirebaseUid?: string | null;
  }): Promise<CreateMembershipResult> {
    const cleanIdempotency = (params.idempotencyKey || '').trim();
    if (cleanIdempotency.length < 8 || cleanIdempotency.length > 128) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'A valid Idempotency-Key header is required to issue a membership card.'
      };
    }

    const validation = validateMembershipDraft(params.input, params.input.cardLanguage || 'en');
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Please review the highlighted membership fields and try again.',
        fieldErrors: validation.errors
      };
    }

    const sanitizedPhoto = validateAndSanitizePhotoDataUrl(params.input.photoDataUrl);
    if (!sanitizedPhoto.ok) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_PHOTO',
        message: sanitizedPhoto.error,
        fieldErrors: { photoDataUrl: sanitizedPhoto.error }
      };
    }

    const cleanFullName = sanitizeCardText(params.input.fullName);
    const cleanMobile = normalizeMobileDigits(params.input.mobileNumber);
    const mobileHash = await hashMobileNumberAsync(cleanMobile);
    const mobileLast4 = cleanMobile.slice(-4);
    const mobileEncrypted = encryptMemberMobile(cleanMobile);
    const cleanDob = params.input.dateOfBirth.trim();
    const cleanBloodGroup = normalizeBloodGroupCode(params.input.bloodGroup);
    const cleanStationTown = sanitizeCardText(params.input.stationTown || '').toUpperCase();
    const cleanLocality = sanitizeCardText(params.input.locality);
    const cleanJurisdiction = sanitizeCardText(params.input.wardJurisdiction || 'VVCMC') || 'VVCMC';
    const cleanWardNumber =
      typeof params.input.residentialWardNumber === 'number' &&
      Number.isInteger(params.input.residentialWardNumber) &&
      params.input.residentialWardNumber > 0
        ? params.input.residentialWardNumber
        : null;
    const cleanAddress = sanitizeCardText(params.input.address);
    const cleanLang = normalizeLang(params.input.cardLanguage);
    const ipHash = hashClientIp(params.clientIp);

    const commaIndex = sanitizedPhoto.dataUrl.indexOf(',');
    const photoBase64 = commaIndex >= 0 ? sanitizedPhoto.dataUrl.slice(commaIndex + 1) : '';
    const photoSha256 = crypto
      .createHash('sha256')
      .update(Buffer.from(photoBase64, 'base64'))
      .digest('hex');

    const findByIdemStmt = this.db.prepare<[string], StoredMembershipRow>(
      `SELECT membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4,
              date_of_birth, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
              address, card_language, photo_object_key,
              record_status, owner_firebase_uid, issued_at
       FROM bva_memberships_v3
       WHERE idempotency_key = ?
       LIMIT 1`
    );

    const insertPhotoStmt = this.db.prepare(
      `INSERT INTO bva_member_photos_v3 (object_key, mime_type, byte_size, sha256, data_base64, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    const insertMemberStmt = this.db.prepare(
      `INSERT INTO bva_memberships_v3 (
        membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4, mobile_number_encrypted,
        date_of_birth, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
        address, card_language, photo_object_key,
        record_status, consent_voluntary, consent_public_card, owner_firebase_uid,
        created_ip_hash, issued_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, 1, ?, ?, ?)`
    );

    const findActiveByLast4Stmt = this.db.prepare<
      [string],
      { membership_code: string; mobile_number_hash: string }
    >(
      `SELECT membership_code, mobile_number_hash
       FROM bva_memberships_v3
       WHERE mobile_last4 = ? AND record_status = 'active'
       LIMIT 100`
    );

    const runTx = this.db.transaction((): CreateMembershipResult => {
      const existing = findByIdemStmt.get(cleanIdempotency);
      if (existing) {
        const record = toPersonalRecord(existing, params.publicOrigin);
        return {
          ok: true,
          created: false,
          record,
          personalAccessToken: signPersonalAccessToken(record.membershipCode)
        };
      }

      // Enforce strict 1 mobile number = 1 active registration inside the exclusive transaction
      const activeMobileCandidates = findActiveByLast4Stmt.all(mobileLast4);
      for (const candidate of activeMobileCandidates) {
        if (verifyMobileNumberHash(cleanMobile, candidate.mobile_number_hash)) {
          return {
            ok: false,
            status: 409,
            code: 'DUPLICATE_MOBILE_NUMBER',
            message:
              'This mobile number is already registered with an active BVA membership card. Only one registration is allowed per mobile number. Please view your existing card under My Saved Card or My BVA Membership Card.',
            fieldErrors: {
              mobileNumber:
                'This mobile number is already registered. Only one membership is allowed per mobile number.'
            }
          };
        }
      }

      const issuedAt = new Date().toISOString();
      const photoObjectKey = crypto.randomUUID();
      insertPhotoStmt.run(
        photoObjectKey,
        sanitizedPhoto.mimeType,
        sanitizedPhoto.byteLength,
        photoSha256,
        photoBase64,
        issuedAt
      );

      for (let attempt = 0; attempt < 6; attempt++) {
        const candidateCode = this.codeGenerator();
        try {
          insertMemberStmt.run(
            candidateCode,
            cleanIdempotency,
            cleanFullName,
            mobileHash,
            mobileLast4,
            mobileEncrypted,
            cleanDob,
            cleanBloodGroup,
            cleanStationTown,
            cleanLocality,
            cleanJurisdiction,
            cleanWardNumber,
            cleanAddress,
            cleanLang,
            photoObjectKey,
            params.ownerFirebaseUid || null,
            ipHash,
            issuedAt
          );

          const record: PersonalMembershipCardRecord = {
            membershipCode: candidateCode,
            fullName: cleanFullName,
            bloodGroup: cleanBloodGroup,
            stationTown: cleanStationTown || cleanLocality,
            locality: cleanLocality,
            wardJurisdiction: cleanJurisdiction,
            residentialWardNumber: cleanWardNumber,
            dateOfBirth: cleanDob,
            address: cleanAddress,
            cardLanguage: cleanLang,
            photoDataUrl: buildPhotoRouteUrl(photoObjectKey),
            issuedAt,
            qrUrl: buildPublicMembershipQrUrl(params.publicOrigin, candidateCode),
            recordStatus: 'active',
            accessLevel: 'personal',
            hasLinkedGoogleAccount: Boolean(params.ownerFirebaseUid)
          };

          return {
            ok: true,
            created: true,
            record,
            personalAccessToken: signPersonalAccessToken(candidateCode)
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('UNIQUE constraint failed') && msg.includes('membership_code')) {
            continue;
          }
          if (msg.includes('UNIQUE constraint failed') && msg.includes('idempotency_key')) {
            const raced = findByIdemStmt.get(cleanIdempotency);
            if (raced) {
              const record = toPersonalRecord(raced, params.publicOrigin);
              return {
                ok: true,
                created: false,
                record,
                personalAccessToken: signPersonalAccessToken(record.membershipCode)
              };
            }
          }
          throw err;
        }
      }

      return {
        ok: false,
        status: 500,
        code: 'CODE_GENERATION_FAILED',
        message: 'Unable to issue a unique membership number right now. Please try again.'
      };
    });

    return runTx();
  }

  public async getPublicMembershipByCode(
    rawCode: string,
    publicOrigin: string
  ): Promise<PublicLookupResult> {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return { found: false, reason: 'invalid-format' };
    }

    const row = this.db
      .prepare<
        [string],
        Pick<
          StoredMembershipRow,
          | 'membership_code'
          | 'full_name'
          | 'blood_group'
          | 'station_town'
          | 'locality'
          | 'ward_jurisdiction'
          | 'residential_ward_number'
          | 'card_language'
          | 'photo_object_key'
          | 'issued_at'
          | 'owner_firebase_uid'
        >
      >(
        `SELECT membership_code, full_name, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
                card_language, photo_object_key, issued_at, owner_firebase_uid
         FROM bva_memberships_v3
         WHERE membership_code = ? AND record_status = 'active'
         LIMIT 1`
      )
      .get(normalized);

    if (!row) {
      return { found: false, reason: 'not-found' };
    }

    return {
      found: true,
      record: toPublicRecord(row, publicOrigin)
    };
  }

  public async lookupMembershipsByMobile(
    rawMobile: string,
    publicOrigin: string
  ): Promise<MobileLookupResult> {
    if (!isValidIndianMobileFormat(rawMobile)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MOBILE',
        message: 'Enter a valid 10-digit Indian mobile number.'
      };
    }

    const cleanMobile = normalizeMobileDigits(rawMobile);
    const last4 = cleanMobile.slice(-4);

    const candidates = this.db
      .prepare<
        [string],
        Pick<
          StoredMembershipRow,
          | 'membership_code'
          | 'full_name'
          | 'blood_group'
          | 'station_town'
          | 'locality'
          | 'ward_jurisdiction'
          | 'residential_ward_number'
          | 'card_language'
          | 'photo_object_key'
          | 'issued_at'
          | 'owner_firebase_uid'
          | 'mobile_number_hash'
          | 'mobile_number_encrypted'
        >
      >(
        `SELECT membership_code, full_name, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
                card_language, photo_object_key, issued_at, owner_firebase_uid, mobile_number_hash, mobile_number_encrypted
         FROM bva_memberships_v3
         WHERE mobile_last4 = ? AND record_status = 'active'
         ORDER BY issued_at DESC
         LIMIT 50`
      )
      .all(last4);

    const matches: PublicMembershipCardRecord[] = [];
    for (const row of candidates) {
      if (await verifyMobileNumberHashAsync(cleanMobile, row.mobile_number_hash)) {
        if (!row.mobile_number_encrypted) {
          try {
            this.db
              .prepare(`UPDATE bva_memberships_v3 SET mobile_number_encrypted = ? WHERE membership_code = ?`)
              .run(encryptMemberMobile(cleanMobile), row.membership_code);
          } catch {
            // Best-effort backfill
          }
        }
        matches.push(toPublicRecord(row, publicOrigin));
        if (matches.length >= 10) break;
      }
    }

    if (matches.length === 0) {
      return {
        ok: false,
        status: 404,
        code: 'NOT_FOUND',
        message: 'No active saved membership card matches this mobile number.'
      };
    }

    return { ok: true, records: matches };
  }

  public async unlockPersonalMembership(params: {
    rawCode: string;
    mobileNumber?: string;
    firebaseUid?: string | null;
    publicOrigin: string;
  }): Promise<PersonalUnlockResult> {
    const normalized = normalizeMembershipCode(params.rawCode);
    if (!isValidMembershipCode(normalized)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CODE',
        message: 'Invalid membership number format.'
      };
    }

    const row = this.db
      .prepare<[string], StoredMembershipRow>(
        `SELECT membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4,
                mobile_number_encrypted,
                date_of_birth, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
                address, card_language, photo_object_key,
                record_status, owner_firebase_uid, issued_at
         FROM bva_memberships_v3
         WHERE membership_code = ? AND record_status = 'active'
         LIMIT 1`
      )
      .get(normalized);

    if (!row) {
      return {
        ok: false,
        status: 404,
        code: 'NOT_FOUND',
        message: 'No membership record matches this number.'
      };
    }

    const verifiedByFirebase = Boolean(
      params.firebaseUid &&
        row.owner_firebase_uid &&
        params.firebaseUid === row.owner_firebase_uid
    );
    const cleanMobile = normalizeMobileDigits(params.mobileNumber || '');
    const verifiedByMobile = Boolean(
      cleanMobile.length === 10 &&
        (await verifyMobileNumberHashAsync(cleanMobile, row.mobile_number_hash))
    );

    if (!verifiedByFirebase && !verifiedByMobile) {
      return {
        ok: false,
        status: 403,
        code: 'VERIFICATION_FAILED',
        message: 'Verification did not match the registered member details.'
      };
    }

    if (verifiedByMobile && !row.mobile_number_encrypted) {
      try {
        this.db
          .prepare(`UPDATE bva_memberships_v3 SET mobile_number_encrypted = ? WHERE membership_code = ?`)
          .run(encryptMemberMobile(cleanMobile), row.membership_code);
      } catch {
        // Best-effort backfill
      }
    }

    const record = toPersonalRecord(row, params.publicOrigin);
    return {
      ok: true,
      record,
      personalAccessToken: signPersonalAccessToken(record.membershipCode)
    };
  }

  public async getPersonalMembershipByCode(
    rawCode: string,
    publicOrigin: string,
    accessCheck: { personalAccessToken?: string; firebaseUid?: string | null }
  ): Promise<PersonalUnlockResult> {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CODE',
        message: 'Invalid membership number format.'
      };
    }

    const tokenValid = Boolean(
      accessCheck.personalAccessToken &&
        verifyPersonalAccessToken(accessCheck.personalAccessToken, normalized)
    );

    if (!tokenValid && !accessCheck.firebaseUid) {
      return {
        ok: false,
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Member access verification is required to view personal card details.'
      };
    }

    const row = this.db
      .prepare<[string], StoredMembershipRow>(
        `SELECT membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4,
                date_of_birth, blood_group, station_town, locality, ward_jurisdiction, residential_ward_number,
                address, card_language, photo_object_key,
                record_status, owner_firebase_uid, issued_at
         FROM bva_memberships_v3
         WHERE membership_code = ? AND record_status = 'active'
         LIMIT 1`
      )
      .get(normalized);

    if (!row) {
      return {
        ok: false,
        status: 404,
        code: 'NOT_FOUND',
        message: 'No membership record matches this number.'
      };
    }

    const firebaseMatch = Boolean(
      accessCheck.firebaseUid &&
        row.owner_firebase_uid &&
        accessCheck.firebaseUid === row.owner_firebase_uid
    );

    if (!tokenValid && !firebaseMatch) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN',
        message: 'You do not have access to personal details for this membership card.'
      };
    }

    const record = toPersonalRecord(row, publicOrigin);
    return {
      ok: true,
      record,
      personalAccessToken:
        accessCheck.personalAccessToken && tokenValid
          ? accessCheck.personalAccessToken
          : signPersonalAccessToken(record.membershipCode)
    };
  }

  public async getPhotoByObjectKey(objectKey: string): Promise<StoredPhotoPayload | null> {
    if (!PHOTO_OBJECT_KEY_REGEX.test(objectKey || '')) {
      return null;
    }
    const row = this.db
      .prepare<
        [string],
        { object_key: string; mime_type: string; sha256: string; data_base64: string }
      >(
        `SELECT object_key, mime_type, sha256, data_base64
         FROM bva_member_photos_v3
         WHERE object_key = ?
         LIMIT 1`
      )
      .get(objectKey);

    if (!row) return null;
    return {
      objectKey: row.object_key,
      mimeType: row.mime_type,
      buffer: Buffer.from(row.data_base64, 'base64'),
      sha256: row.sha256
    };
  }

  public close(): void {
    this.db.close();
  }
}
