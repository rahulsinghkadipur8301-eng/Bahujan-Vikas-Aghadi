import crypto from 'node:crypto';
import { CROCKFORD_ALPHABET } from '../utils/membershipRules.ts';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getMasterKeyMaterial(): Buffer {
  const configured = (
    process.env.OPS_MASTER_SECRET ||
    process.env.MEMBERSHIP_TOKEN_SECRET ||
    process.env.SQL_PASSWORD ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ''
  ).trim();
  const seed = configured.length >= 12 ? configured : EPHEMERAL_FALLBACK_SECRET;
  return crypto.createHash('sha256').update(`bva-ops-v4:${seed}`).digest();
}

export function hashStaffPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt_v1:${salt}:${derived}`;
}

export function verifyStaffPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt_v1') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function validateStaffPasswordStrength(password: string): { valid: boolean; reason?: string } {
  if (!password || password.length < 12) {
    return { valid: false, reason: 'Password must be at least 12 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, reason: 'Password must be 128 characters or fewer.' };
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasUpper || !hasLower || !hasDigit) {
    return {
      valid: false,
      reason: 'Password must include uppercase, lowercase, and numeric characters.'
    };
  }
  return { valid: true };
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(input: string): Buffer {
  const cleaned = (input || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/**
 * RFC-6238 TOTP (HMAC-SHA1, 6 digits, 30-second window) implemented with pure Node crypto.
 */
export function generateTotpCode(
  base32Secret: string,
  timestampMs = Date.now(),
  stepSeconds = 30
): string {
  const key = decodeBase32(base32Secret);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(
  base32Secret: string,
  submittedCode: string,
  windowSteps = 1,
  timestampMs = Date.now()
): boolean {
  const cleaned = (submittedCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) return false;
  const submittedBuf = Buffer.from(cleaned, 'utf8');
  for (let offset = -windowSteps; offset <= windowSteps; offset++) {
    const expected = generateTotpCode(base32Secret, timestampMs + offset * 30_000);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (crypto.timingSafeEqual(submittedBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}

export function buildTotpOtpauthUri(
  email: string,
  base32Secret: string,
  issuer = 'BVA Membership Operations Centre'
): string {
  const cleanEmail = email.trim().toLowerCase();
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(cleanEmail)}`;
  return `otpauth://totp/${label}?secret=${encodeURIComponent(base32Secret)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function encryptMfaSecret(base32Secret: string): string {
  const key = getMasterKeyMaterial();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(base32Secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `gcm1:${iv.toString('base64url')}:${tag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

export function decryptMfaSecret(encoded: string): string {
  const parts = (encoded || '').split(':');
  if (parts.length !== 4 || parts[0] !== 'gcm1') {
    throw new Error('Invalid encrypted MFA secret envelope');
  }
  const key = getMasterKeyMaterial();
  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

export function encryptMemberMobile(normalized10DigitMobile: string): string {
  const clean = (normalized10DigitMobile || '').replace(/\D+/g, '').slice(-10);
  const key = getMasterKeyMaterial();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `mob1:${iv.toString('base64url')}:${tag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

export function decryptMemberMobile(encoded: string | null | undefined): string | null {
  if (!encoded || typeof encoded !== 'string') return null;
  const parts = encoded.split(':');
  if (parts.length !== 4 || parts[0] !== 'mob1') return null;
  try {
    const key = getMasterKeyMaterial();
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return /^[6-9]\d{9}$/.test(plain) ? plain : null;
  } catch {
    return null;
  }
}

export function generateSessionToken(): string {
  return `bva_ops_${crypto.randomBytes(32).toString('base64url')}`;
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a strict BVA-XXXXX CSPRNG Crockford Base32 code for Nagarsevaks / Authorized Ward Representatives.
 * Stored in the global shared bva_referral_codes registry to enforce cross-category uniqueness.
 */
export function generateRepresentativeReferralCode(_wardNumber?: number): string {
  const bytes = crypto.randomBytes(5);
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += CROCKFORD_ALPHABET[bytes[i] & 31];
  }
  return `BVA-${suffix}`;
}

/**
 * Generates a strict BVA-XXX (3 chars) or BVA-XXXX (4 chars) CSPRNG Crockford Base32 code
 * for admin-created Named Individual referral owners.
 */
export function generateNamedReferralCode(length: 3 | 4 = 4): string {
  const charLen = length === 3 ? 3 : 4;
  const bytes = crypto.randomBytes(charLen);
  let suffix = '';
  for (let i = 0; i < charLen; i++) {
    suffix += CROCKFORD_ALPHABET[bytes[i] & 31];
  }
  return `BVA-${suffix}`;
}

export function generateEntityId(prefix: string): string {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += CROCKFORD_ALPHABET[bytes[i] & 31];
  }
  return `${prefix}-${suffix}`;
}

export function maskMobileLast4(last4: string): string {
  const clean = (last4 || '').replace(/\D+/g, '').slice(-4);
  return clean ? `••••••${clean}` : '••••••••••';
}

export function maskDateOfBirth(dob: string): string {
  const clean = (dob || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return `${clean.slice(0, 4)}-••-••`;
  }
  return '••••-••-••';
}

export function maskAddress(address: string): string {
  const clean = (address || '').trim();
  if (!clean) return '—';
  if (clean.length <= 12) return '••••••••';
  return `${clean.slice(0, 12)}… [Masked]`;
}
