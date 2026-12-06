import crypto from 'node:crypto';
import { promisify } from 'node:util';
import {
  CROCKFORD_ALPHABET,
  MembershipDraftInput,
  MembershipValidationErrors,
  PersonalMembershipCardRecord,
  PublicMembershipCardRecord
} from '../utils/membershipRules.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getTokenSecret(): string {
  const configured = (process.env.MEMBERSHIP_TOKEN_SECRET || '').trim();
  if (configured.length >= 16) return configured;
  const derivedSeed = (
    process.env.OPS_MASTER_SECRET ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.SQL_PASSWORD ||
    ''
  ).trim();
  if (derivedSeed.length >= 12) {
    return crypto.createHash('sha256').update(`bva-membership-token-v1:${derivedSeed}`).digest('hex');
  }
  return EPHEMERAL_SECRET;
}

/**
 * Generates a cryptographically random 5-character Crockford Base32 membership number:
 * BVA-XXXXX (32^5 = 33,554,432 combinations, CSPRNG, backed by global DB uniqueness + retries).
 * Never derived from Aadhaar, birth date, address, mobile number, or name.
 * Also functions as the member's permanent single referral code.
 */
export function generateCryptographicMembershipCode(): string {
  const bytes = crypto.randomBytes(5);
  let chars = '';
  for (let i = 0; i < 5; i++) {
    chars += CROCKFORD_ALPHABET[bytes[i] & 31];
  }
  return `BVA-${chars}`;
}

const scryptAsync = promisify(crypto.scrypt);

/**
 * Hashes a normalized 10-digit Indian mobile number with per-record random 16-byte salt
 * using scrypt so mobile numbers are never stored in plaintext and verify in constant time.
 */
export function hashMobileNumber(normalized10DigitMobile: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(normalized10DigitMobile, salt, 32).toString('hex');
  return `v1:${salt}:${derived}`;
}

/**
 * Non-blocking async scrypt mobile hash using libuv worker threads so concurrent registrations
 * never stall the Node.js event loop.
 */
export async function hashMobileNumberAsync(normalized10DigitMobile: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(normalized10DigitMobile, salt, 32)) as Buffer;
  return `v1:${salt}:${derived.toString('hex')}`;
}

export function verifyMobileNumberHash(
  normalized10DigitMobile: string,
  storedHash: string
): boolean {
  if (!normalized10DigitMobile || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(normalized10DigitMobile, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function verifyMobileNumberHashAsync(
  normalized10DigitMobile: string,
  storedHash: string
): Promise<boolean> {
  if (!normalized10DigitMobile || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = (await scryptAsync(normalized10DigitMobile, salt, 32)) as Buffer;
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

const runtimeStats = {
  codeCollisionRetries: 0,
  idempotentReplays: 0,
  duplicateCheckSkippedBackpressure: 0
};

export function recordCollisionRetry(): void {
  runtimeStats.codeCollisionRetries += 1;
}

export function recordIdempotentReplay(): void {
  runtimeStats.idempotentReplays += 1;
}

export function recordDuplicateCheckBackpressure(): void {
  runtimeStats.duplicateCheckSkippedBackpressure += 1;
}

export function getMembershipRuntimeStats() {
  return { ...runtimeStats };
}

/**
 * One-way salted hash for IP rate/audit metadata so raw client IPs are never persisted.
 */
export function hashClientIp(rawIp?: string): string | null {
  const trimmed = (rawIp || '').trim();
  if (!trimmed) return null;
  return crypto
    .createHmac('sha256', getTokenSecret())
    .update(`ip:${trimmed}`)
    .digest('hex')
    .slice(0, 32);
}

/**
 * Signs a short-lived HMAC-SHA256 bearer token scoped strictly to one membershipCode
 * for protected personal-card endpoints (kept in client JS memory only).
 */
export function signPersonalAccessToken(
  membershipCode: string,
  ttlSeconds = 1800
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${membershipCode}.${exp}`;
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payload)
    .digest('base64url');
  return `bva_pat_${Buffer.from(payload, 'utf8').toString('base64url')}.${sig}`;
}

export function verifyPersonalAccessToken(
  token: string,
  expectedMembershipCode: string,
  nowEpochSec = Math.floor(Date.now() / 1000)
): boolean {
  if (!token || !token.startsWith('bva_pat_')) return false;
  const rest = token.slice('bva_pat_'.length);
  const dotIdx = rest.indexOf('.');
  if (dotIdx <= 0) return false;
  const encodedPayload = rest.slice(0, dotIdx);
  const providedSig = rest.slice(dotIdx + 1);
  if (!providedSig) return false;

  let payload: string;
  try {
    payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
  } catch {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return false;
  }

  const sep = payload.lastIndexOf('.');
  if (sep <= 0) return false;
  const code = payload.slice(0, sep);
  const exp = Number(payload.slice(sep + 1));
  if (!Number.isFinite(exp) || exp < nowEpochSec) return false;
  return code === expectedMembershipCode;
}

export const PHOTO_OBJECT_KEY_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildPhotoRouteUrl(objectKey: string): string {
  return `/api/memberships/photos/${encodeURIComponent(objectKey)}`;
}

export type CreateMembershipResult =
  | {
      ok: true;
      created: boolean;
      record: PersonalMembershipCardRecord;
      personalAccessToken: string;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      fieldErrors?: MembershipValidationErrors;
    };

export type PublicLookupResult =
  | { found: true; record: PublicMembershipCardRecord }
  | { found: false; reason: 'invalid-format' | 'not-found' | 'inactive' | 'revoked' };

export type MobileLookupResult =
  | { ok: true; records: PublicMembershipCardRecord[] }
  | { ok: false; status: number; code: string; message: string };

export type PersonalUnlockResult =
  | {
      ok: true;
      record: PersonalMembershipCardRecord;
      personalAccessToken: string;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
    };

export interface StoredPhotoPayload {
  objectKey: string;
  mimeType: string;
  buffer: Buffer;
  sha256: string;
}

export interface MembershipRepository {
  createMembership(params: {
    input: MembershipDraftInput;
    idempotencyKey: string;
    publicOrigin: string;
    clientIp?: string;
    ownerFirebaseUid?: string | null;
  }): Promise<CreateMembershipResult>;

  getPublicMembershipByCode(
    rawCode: string,
    publicOrigin: string
  ): Promise<PublicLookupResult>;

  lookupMembershipsByMobile(
    rawMobile: string,
    publicOrigin: string
  ): Promise<MobileLookupResult>;

  unlockPersonalMembership(params: {
    rawCode: string;
    mobileNumber?: string;
    firebaseUid?: string | null;
    publicOrigin: string;
  }): Promise<PersonalUnlockResult>;

  getPersonalMembershipByCode(
    rawCode: string,
    publicOrigin: string,
    accessCheck: { personalAccessToken?: string; firebaseUid?: string | null }
  ): Promise<PersonalUnlockResult>;

  getPhotoByObjectKey(objectKey: string): Promise<StoredPhotoPayload | null>;

  close(): Promise<void> | void;
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  public check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(key) || [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      this.buckets.set(key, recent);
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    this.buckets.set(key, recent);

    if (this.buckets.size > 4000) {
      for (const [k, list] of this.buckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          this.buckets.delete(k);
        }
      }
    }

    return { allowed: true, retryAfterSec: 0 };
  }
}
