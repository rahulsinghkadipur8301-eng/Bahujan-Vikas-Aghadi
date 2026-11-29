import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  CROCKFORD_ALPHABET,
  CardLanguage,
  MembershipDraftInput,
  PublicMembershipCardRecord,
  buildPublicMembershipQrUrl,
  isValidMembershipCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  sanitizeCardText,
  validateMembershipDraft
} from '../utils/membershipRules';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer';

interface MembershipRow {
  membership_code: string;
  full_name: string;
  locality: string;
  date_of_birth: string;
  address: string;
  card_language: CardLanguage;
  photo_data_url: string;
  issued_at: string;
}

export interface CreateMembershipResult {
  ok: true;
  created: boolean;
  record: PublicMembershipCardRecord;
}

export interface MembershipStoreError {
  ok: false;
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

/**
 * Generates a cryptographically secure, nonsequential Crockford Base32 membership code:
 * BVA-XXXXX-XXXXX-XXXXX-XXXXX (20 random Base32 characters = 100 bits of entropy).
 */
export function generateCryptographicMembershipCode(): string {
  const bytes = crypto.randomBytes(20);
  let chars = '';
  for (let i = 0; i < 20; i++) {
    // 256 is an exact multiple of 32 (8 * 32 = 256) so modulo 32 has zero bias
    chars += CROCKFORD_ALPHABET[bytes[i] & 31];
  }
  return `BVA-${chars.slice(0, 5)}-${chars.slice(5, 10)}-${chars.slice(10, 15)}-${chars.slice(15, 20)}`;
}

/**
 * Strict server-side response whitelist: ONLY the consented public card fields leave the server.
 * Internal mobile_number, idempotency_key, id, and IP hashes are NEVER returned.
 */
function toPublicCardRecord(
  row: MembershipRow,
  publicOrigin: string
): PublicMembershipCardRecord {
  return {
    membershipCode: row.membership_code,
    fullName: row.full_name,
    locality: row.locality,
    dateOfBirth: row.date_of_birth,
    address: row.address,
    cardLanguage: row.card_language,
    photoDataUrl: row.photo_data_url,
    issuedAt: row.issued_at,
    qrUrl: buildPublicMembershipQrUrl(publicOrigin, row.membership_code)
  };
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const cutoff = now - this.windowMs;
    const prev = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    if (prev.length >= this.maxRequests) {
      const oldest = prev[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.hits.set(key, prev);
      return { allowed: false, retryAfterSec };
    }
    prev.push(now);
    this.hits.set(key, prev);
    // Prevent unbounded growth on long-running processes
    if (this.hits.size > 4000) {
      for (const [k, list] of this.hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) {
          this.hits.delete(k);
        }
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }
}

export class MembershipStore {
  private readonly db: Database.Database;
  private readonly ipHashSalt: string;
  private readonly codeGenerator: () => string;

  constructor(options: {
    dbPath: string;
    migrationSqlPath?: string;
    ipHashSalt?: string;
    codeGenerator?: () => string;
  }) {
    if (options.dbPath !== ':memory:') {
      const dir = path.dirname(options.dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new Database(options.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.ipHashSalt =
      options.ipHashSalt || crypto.randomBytes(16).toString('hex');
    this.codeGenerator = options.codeGenerator || generateCryptographicMembershipCode;

    const migrationPath =
      options.migrationSqlPath ||
      path.resolve(process.cwd(), 'db', 'migrations', '001_create_bva_memberships.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    this.db.exec(sql);
  }

  close(): void {
    this.db.close();
  }

  private hashIp(ip: string | undefined): string | null {
    if (!ip) return null;
    return crypto
      .createHmac('sha256', this.ipHashSalt)
      .update(ip)
      .digest('hex')
      .slice(0, 24);
  }

  createMembership(params: {
    input: MembershipDraftInput;
    idempotencyKey: string;
    publicOrigin: string;
    clientIp?: string;
  }): CreateMembershipResult | MembershipStoreError {
    const cleanKey = (params.idempotencyKey || '').trim();
    if (!cleanKey || cleanKey.length < 12 || cleanKey.length > 128) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'A valid Idempotency-Key header is required.'
      };
    }

    // Fast path: return existing record if this idempotency key was already saved
    const selectByKey = this.db.prepare<[string], MembershipRow>(
      `SELECT membership_code, full_name, locality, date_of_birth, address, card_language, photo_data_url, issued_at
       FROM bva_memberships
       WHERE idempotency_key = ?`
    );
    const existing = selectByKey.get(cleanKey);
    if (existing) {
      return {
        ok: true,
        created: false,
        record: toPublicCardRecord(existing, params.publicOrigin)
      };
    }

    // Validate fields strictly on the server
    const uiLang: CardLanguage =
      params.input.cardLanguage === 'mr' ||
      params.input.cardLanguage === 'hi' ||
      params.input.cardLanguage === 'en'
        ? params.input.cardLanguage
        : 'en';
    const validation = validateMembershipDraft(params.input, uiLang);
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Please review the highlighted membership fields.',
        fieldErrors: validation.errors
      };
    }

    // Validate binary image magic bytes + strip EXIF / ancillary metadata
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

    const fullName = sanitizeCardText(params.input.fullName);
    const mobileNumber = normalizeMobileDigits(params.input.mobileNumber);
    const dateOfBirth = params.input.dateOfBirth.trim();
    const locality = sanitizeCardText(params.input.locality);
    const address = sanitizeCardText(params.input.address);
    const issuedAt = new Date().toISOString();
    const ipHash = this.hashIp(params.clientIp);

    const insertStmt = this.db.prepare(
      `INSERT INTO bva_memberships (
         membership_code,
         idempotency_key,
         full_name,
         mobile_number,
         date_of_birth,
         locality,
         address,
         card_language,
         photo_data_url,
         consent_voluntary,
         consent_public_card,
         issued_at,
         created_ip_hash
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)`
    );

    const atomicCreate = this.db.transaction((): CreateMembershipResult => {
      // Re-check inside transaction for concurrency safety
      const raced = selectByKey.get(cleanKey);
      if (raced) {
        return {
          ok: true,
          created: false,
          record: toPublicCardRecord(raced, params.publicOrigin)
        };
      }

      const MAX_COLLISION_RETRIES = 6;
      for (let attempt = 0; attempt < MAX_COLLISION_RETRIES; attempt++) {
        const candidateCode = this.codeGenerator();
        try {
          insertStmt.run(
            candidateCode,
            cleanKey,
            fullName,
            mobileNumber,
            dateOfBirth,
            locality,
            address,
            uiLang,
            sanitizedPhoto.dataUrl,
            issuedAt,
            ipHash
          );
          return {
            ok: true,
            created: true,
            record: toPublicCardRecord(
              {
                membership_code: candidateCode,
                full_name: fullName,
                locality,
                date_of_birth: dateOfBirth,
                address,
                card_language: uiLang,
                photo_data_url: sanitizedPhoto.dataUrl,
                issued_at: issuedAt
              },
              params.publicOrigin
            )
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('UNIQUE constraint failed: bva_memberships.idempotency_key')) {
            const winner = selectByKey.get(cleanKey);
            if (winner) {
              return {
                ok: true,
                created: false,
                record: toPublicCardRecord(winner, params.publicOrigin)
              };
            }
          }
          if (msg.includes('UNIQUE constraint failed: bva_memberships.membership_code')) {
            continue; // Safe collision retry
          }
          throw err;
        }
      }
      throw new Error('Could not allocate a unique membership code after retries.');
    });

    try {
      return atomicCreate();
    } catch {
      return {
        ok: false,
        status: 500,
        code: 'PERSISTENCE_ERROR',
        message: 'Could not save the membership record right now. Please try again.'
      };
    }
  }

  getPublicMembershipByCode(
    rawCode: string,
    publicOrigin: string
  ): { found: true; record: PublicMembershipCardRecord } | { found: false; invalidFormat?: boolean } {
    const normalized = normalizeMembershipCode(rawCode);
    if (!isValidMembershipCode(normalized)) {
      return { found: false, invalidFormat: true };
    }
    const row = this.db
      .prepare<[string], MembershipRow>(
        `SELECT membership_code, full_name, locality, date_of_birth, address, card_language, photo_data_url, issued_at
         FROM bva_memberships
         WHERE membership_code = ?`
      )
      .get(normalized);

    if (!row) {
      return { found: false };
    }
    return {
      found: true,
      record: toPublicCardRecord(row, publicOrigin)
    };
  }
}
