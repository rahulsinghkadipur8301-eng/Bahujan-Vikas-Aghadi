import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, closePostgresPool } from '../db/index.ts';
import { bvaMemberPhotos, bvaMemberships } from '../db/schema.ts';
import {
  CardLanguage,
  MembershipDraftInput,
  PersonalMembershipCardRecord,
  PublicMembershipCardRecord,
  buildPublicMembershipQrUrl,
  isValidMembershipCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  sanitizeCardText,
  validateMembershipDraft
} from '../utils/membershipRules.ts';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer.ts';
import {
  CreateMembershipResult,
  MembershipRepository,
  PHOTO_OBJECT_KEY_REGEX,
  PersonalUnlockResult,
  PublicLookupResult,
  StoredPhotoPayload,
  buildPhotoRouteUrl,
  generateCryptographicMembershipCode,
  hashClientIp,
  hashMobileNumber,
  signPersonalAccessToken,
  verifyMobileNumberHash,
  verifyPersonalAccessToken
} from './membershipSecurity.ts';

function normalizeCardLanguage(raw: string): CardLanguage {
  return raw === 'en' || raw === 'hi' ? raw : 'mr';
}

function toPublicRecord(
  row: {
    membershipCode: string;
    fullName: string;
    locality: string;
    cardLanguage: string;
    photoObjectKey: string;
    issuedAt: Date;
    recordStatus: string;
    ownerFirebaseUid: string | null;
  },
  publicOrigin: string
): PublicMembershipCardRecord {
  return {
    membershipCode: row.membershipCode,
    fullName: row.fullName,
    locality: row.locality,
    cardLanguage: normalizeCardLanguage(row.cardLanguage),
    photoDataUrl: buildPhotoRouteUrl(row.photoObjectKey),
    issuedAt: row.issuedAt.toISOString(),
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membershipCode),
    recordStatus: 'active',
    accessLevel: 'public',
    hasLinkedGoogleAccount: Boolean(row.ownerFirebaseUid)
  };
}

function toPersonalRecord(
  row: {
    membershipCode: string;
    fullName: string;
    locality: string;
    dateOfBirth: string;
    address: string;
    cardLanguage: string;
    photoObjectKey: string;
    issuedAt: Date;
    recordStatus: string;
    ownerFirebaseUid: string | null;
  },
  publicOrigin: string
): PersonalMembershipCardRecord {
  return {
    membershipCode: row.membershipCode,
    fullName: row.fullName,
    locality: row.locality,
    dateOfBirth: row.dateOfBirth,
    address: row.address,
    cardLanguage: normalizeCardLanguage(row.cardLanguage),
    photoDataUrl: buildPhotoRouteUrl(row.photoObjectKey),
    issuedAt: row.issuedAt.toISOString(),
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membershipCode),
    recordStatus: 'active',
    accessLevel: 'personal',
    hasLinkedGoogleAccount: Boolean(row.ownerFirebaseUid)
  };
}

function getPgErrorCode(err: unknown): { code?: string; constraint?: string } {
  const target = (err as { cause?: Record<string, unknown> })?.cause || (err as Record<string, unknown>);
  return {
    code: typeof target?.code === 'string' ? target.code : undefined,
    constraint: typeof target?.constraint === 'string' ? target.constraint : undefined
  };
}

export class PostgresMembershipStore implements MembershipRepository {
  private readonly codeGenerator: () => string;

  constructor(options?: { codeGenerator?: () => string }) {
    this.codeGenerator = options?.codeGenerator || generateCryptographicMembershipCode;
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
    const mobileHash = hashMobileNumber(cleanMobile);
    const mobileLast4 = cleanMobile.slice(-4);
    const cleanDob = params.input.dateOfBirth.trim();
    const cleanLocality = sanitizeCardText(params.input.locality);
    const cleanAddress = sanitizeCardText(params.input.address);
    const cleanLang = normalizeCardLanguage(params.input.cardLanguage);
    const ipHash = hashClientIp(params.clientIp);

    const commaIndex = sanitizedPhoto.dataUrl.indexOf(',');
    const photoBase64 = commaIndex >= 0 ? sanitizedPhoto.dataUrl.slice(commaIndex + 1) : '';
    const photoSha256 = crypto
      .createHash('sha256')
      .update(Buffer.from(photoBase64, 'base64'))
      .digest('hex');

    try {
      // Fast-path idempotency lookup before starting write transaction
      const preExisting = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          locality: bvaMemberships.locality,
          dateOfBirth: bvaMemberships.dateOfBirth,
          address: bvaMemberships.address,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.idempotencyKey, cleanIdempotency))
        .limit(1);

      if (preExisting[0]) {
        const record = toPersonalRecord(preExisting[0], params.publicOrigin);
        return {
          ok: true,
          created: false,
          record,
          personalAccessToken: signPersonalAccessToken(record.membershipCode)
        };
      }

      // Atomic ACID issuance with collision retry on unique membership_code
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidateCode = this.codeGenerator();
        const photoObjectKey = crypto.randomUUID();
        try {
          const inserted = await db.transaction(async (tx) => {
            await tx.insert(bvaMemberPhotos).values({
              objectKey: photoObjectKey,
              mimeType: sanitizedPhoto.mimeType,
              byteSize: sanitizedPhoto.byteLength,
              sha256: photoSha256,
              dataBase64: photoBase64
            });

            const rows = await tx
              .insert(bvaMemberships)
              .values({
                membershipCode: candidateCode,
                idempotencyKey: cleanIdempotency,
                fullName: cleanFullName,
                mobileNumberHash: mobileHash,
                mobileLast4,
                dateOfBirth: cleanDob,
                locality: cleanLocality,
                address: cleanAddress,
                cardLanguage: cleanLang,
                photoObjectKey,
                recordStatus: 'active',
                consentVoluntary: true,
                consentPublicCard: true,
                ownerFirebaseUid: params.ownerFirebaseUid || null,
                createdIpHash: ipHash
              })
              .returning({
                membershipCode: bvaMemberships.membershipCode,
                fullName: bvaMemberships.fullName,
                locality: bvaMemberships.locality,
                dateOfBirth: bvaMemberships.dateOfBirth,
                address: bvaMemberships.address,
                cardLanguage: bvaMemberships.cardLanguage,
                photoObjectKey: bvaMemberships.photoObjectKey,
                issuedAt: bvaMemberships.issuedAt,
                recordStatus: bvaMemberships.recordStatus,
                ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
              });

            return rows[0];
          });

          if (inserted) {
            const record = toPersonalRecord(inserted, params.publicOrigin);
            return {
              ok: true,
              created: true,
              record,
              personalAccessToken: signPersonalAccessToken(record.membershipCode)
            };
          }
        } catch (err) {
          const pgErr = getPgErrorCode(err);
          if (pgErr.code === '23505') {
            // Concurrent idempotency race: return the already-committed record cleanly
            if (pgErr.constraint && pgErr.constraint.includes('idempotency')) {
              const raced = await db
                .select({
                  membershipCode: bvaMemberships.membershipCode,
                  fullName: bvaMemberships.fullName,
                  locality: bvaMemberships.locality,
                  dateOfBirth: bvaMemberships.dateOfBirth,
                  address: bvaMemberships.address,
                  cardLanguage: bvaMemberships.cardLanguage,
                  photoObjectKey: bvaMemberships.photoObjectKey,
                  issuedAt: bvaMemberships.issuedAt,
                  recordStatus: bvaMemberships.recordStatus,
                  ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
                })
                .from(bvaMemberships)
                .where(eq(bvaMemberships.idempotencyKey, cleanIdempotency))
                .limit(1);
              if (raced[0]) {
                const record = toPersonalRecord(raced[0], params.publicOrigin);
                return {
                  ok: true,
                  created: false,
                  record,
                  personalAccessToken: signPersonalAccessToken(record.membershipCode)
                };
              }
            }
            // Membership code collision: retry loop with fresh cryptographic code
            continue;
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
    } catch (error) {
      console.error('PostgresMembershipStore.createMembership failed:', error);
      throw new Error('Membership registration service is temporarily unavailable.', {
        cause: error
      });
    }
  }

  public async getPublicMembershipByCode(
    rawCode: string,
    publicOrigin: string
  ): Promise<PublicLookupResult> {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return { found: false, reason: 'invalid-format' };
    }

    try {
      // Strictly select ONLY deliberately public columns — never touch DOB, address, or mobile
      const rows = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          locality: bvaMemberships.locality,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, normalized))
        .limit(1);

      const row = rows[0];
      if (!row || row.recordStatus !== 'active') {
        return { found: false, reason: 'not-found' };
      }

      return {
        found: true,
        record: toPublicRecord(row, publicOrigin)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPublicMembershipByCode failed:', error);
      throw new Error('Membership lookup service is temporarily unavailable.', {
        cause: error
      });
    }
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

    try {
      const rows = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          locality: bvaMemberships.locality,
          dateOfBirth: bvaMemberships.dateOfBirth,
          address: bvaMemberships.address,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          mobileNumberHash: bvaMemberships.mobileNumberHash,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, normalized))
        .limit(1);

      const row = rows[0];
      if (!row || row.recordStatus !== 'active') {
        return {
          ok: false,
          status: 404,
          code: 'NOT_FOUND',
          message: 'No membership record matches this number.'
        };
      }

      const verifiedByFirebase = Boolean(
        params.firebaseUid &&
          row.ownerFirebaseUid &&
          params.firebaseUid === row.ownerFirebaseUid
      );

      const cleanMobile = normalizeMobileDigits(params.mobileNumber || '');
      const verifiedByMobile = Boolean(
        cleanMobile.length === 10 && verifyMobileNumberHash(cleanMobile, row.mobileNumberHash)
      );

      if (!verifiedByFirebase && !verifiedByMobile) {
        return {
          ok: false,
          status: 403,
          code: 'VERIFICATION_FAILED',
          message: 'Verification did not match the registered member details.'
        };
      }

      const record = toPersonalRecord(row, params.publicOrigin);
      return {
        ok: true,
        record,
        personalAccessToken: signPersonalAccessToken(record.membershipCode)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.unlockPersonalMembership failed:', error);
      throw new Error('Unable to verify member access right now.', { cause: error });
    }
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

    try {
      const rows = await db
        .select({
          membershipCode: bvaMemberships.membershipCode,
          fullName: bvaMemberships.fullName,
          locality: bvaMemberships.locality,
          dateOfBirth: bvaMemberships.dateOfBirth,
          address: bvaMemberships.address,
          cardLanguage: bvaMemberships.cardLanguage,
          photoObjectKey: bvaMemberships.photoObjectKey,
          issuedAt: bvaMemberships.issuedAt,
          recordStatus: bvaMemberships.recordStatus,
          ownerFirebaseUid: bvaMemberships.ownerFirebaseUid
        })
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, normalized))
        .limit(1);

      const row = rows[0];
      if (!row || row.recordStatus !== 'active') {
        return {
          ok: false,
          status: 404,
          code: 'NOT_FOUND',
          message: 'No membership record matches this number.'
        };
      }

      const firebaseMatch = Boolean(
        accessCheck.firebaseUid &&
          row.ownerFirebaseUid &&
          accessCheck.firebaseUid === row.ownerFirebaseUid
      );

      if (!tokenValid && !firebaseMatch) {
        return {
          ok: false,
          status: 403,
          code: 'FORBIDDEN',
          message: 'You do not have access to personal details for this membership card.'
        };
      }

      const record = toPersonalRecord(row, paramsOrOrigin(publicOrigin));
      return {
        ok: true,
        record,
        personalAccessToken:
          accessCheck.personalAccessToken && tokenValid
            ? accessCheck.personalAccessToken
            : signPersonalAccessToken(record.membershipCode)
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPersonalMembershipByCode failed:', error);
      throw new Error('Unable to load personal card details right now.', { cause: error });
    }
  }

  public async getPhotoByObjectKey(objectKey: string): Promise<StoredPhotoPayload | null> {
    if (!PHOTO_OBJECT_KEY_REGEX.test(objectKey || '')) {
      return null;
    }
    try {
      const rows = await db
        .select({
          objectKey: bvaMemberPhotos.objectKey,
          mimeType: bvaMemberPhotos.mimeType,
          sha256: bvaMemberPhotos.sha256,
          dataBase64: bvaMemberPhotos.dataBase64
        })
        .from(bvaMemberPhotos)
        .where(eq(bvaMemberPhotos.objectKey, objectKey))
        .limit(1);

      const row = rows[0];
      if (!row) return null;
      return {
        objectKey: row.objectKey,
        mimeType: row.mimeType,
        buffer: Buffer.from(row.dataBase64, 'base64'),
        sha256: row.sha256
      };
    } catch (error) {
      console.error('PostgresMembershipStore.getPhotoByObjectKey failed:', error);
      throw new Error('Unable to load member photograph right now.', { cause: error });
    }
  }

  public async close(): Promise<void> {
    await closePostgresPool();
  }
}

function paramsOrOrigin(origin: string): string {
  return origin;
}
