import crypto from 'node:crypto';
import type express from 'express';
import { normalizeOrigin, parseAllowedOrigins } from './cloudRunSecurity.ts';

export const EVENT_SESSION_COOKIE_NAME = 'bva_event_session';
export const EVENT_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const EVENT_CSRF_HEADER_NAME = 'x-requested-with';
export const EVENT_CSRF_HEADER_VALUE = 'BVA-Event-Portal';

const USERNAME_REGEX = /^[a-z0-9._@-]{3,48}$/;

export function normalizeEventUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidEventUsername(username: string): boolean {
  return USERNAME_REGEX.test(username);
}

export function validateEventPasswordStrength(password: unknown): {
  valid: boolean;
  reason?: string;
} {
  if (typeof password !== 'string') {
    return { valid: false, reason: 'Password is required.' };
  }
  if (password.length < 10) {
    return { valid: false, reason: 'Password must be at least 10 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, reason: 'Password must be 128 characters or fewer.' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      reason: 'Password must include uppercase letters, lowercase letters, and at least one number.'
    };
  }
  return { valid: true };
}

/**
 * Derives a strong server-side scrypt password hash with an explicit random salt.
 */
export function hashEventPassword(
  password: string,
  existingSalt?: string
): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return {
    hash: derived.toString('hex'),
    salt
  };
}

/**
 * Constant-time password comparison against a stored scrypt hash and salt.
 */
export function verifyEventPassword(
  candidatePassword: string,
  storedHash: string,
  storedSalt: string
): boolean {
  if (!candidatePassword || !storedHash || !storedSalt) return false;
  try {
    const derived = crypto.scryptSync(candidatePassword, storedSalt, 64, {
      N: 16384,
      r: 8,
      p: 1
    });
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

/**
 * Constant-time string comparison for env-managed credentials (no length leak on value).
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB) && a.length === b.length;
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function generateSessionToken(): {
  sessionId: string;
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = `bva_evt_${crypto.randomBytes(32).toString('base64url')}`;
  const sessionId = `ESESS-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
  return {
    sessionId,
    rawToken,
    tokenHash: hashSessionToken(rawToken)
  };
}

export function hashClientIp(ip: string): string {
  return crypto.createHash('sha256').update(`bva-evt-ip:${ip}`, 'utf8').digest('hex').slice(0, 32);
}

/**
 * Reads optional environment-managed Event Organizer credentials.
 * If configured, env credentials always take precedence over DB fallback credentials.
 */
export function readEnvEventOrganizer(): {
  username: string;
  password: string;
  displayName: string;
} | null {
  const username = normalizeEventUsername(process.env.EVENT_ORGANIZER_USERNAME);
  const password =
    typeof process.env.EVENT_ORGANIZER_PASSWORD === 'string'
      ? process.env.EVENT_ORGANIZER_PASSWORD
      : '';
  if (!username || !password) return null;
  return {
    username,
    password,
    displayName: 'BVA Event Organizer'
  };
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function extractBearerOrCookieToken(req: express.Request): {
  token: string | null;
  source: 'bearer' | 'cookie' | null;
} {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[EVENT_SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return { token: null, source: null };
}

export function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  return false;
}

export function buildSessionCookieHeader(
  rawToken: string,
  req: express.Request,
  maxAgeSeconds: number
): string {
  const secure = isHttpsRequest(req);
  const parts = [
    `${EVENT_SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/api/event-portal',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    'HttpOnly'
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

/**
 * Verifies CSRF protection on cookie-authenticated mutations.
 * Passes if Authorization: Bearer is present, X-Requested-With matches, or Origin matches Host/X-Forwarded-Host.
 */
export function verifyEventCsrfRequest(req: express.Request): boolean {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ') && auth.length > 16) {
    return true;
  }
  const xrw = req.headers[EVENT_CSRF_HEADER_NAME];
  if (typeof xrw === 'string' && xrw.trim() === EVENT_CSRF_HEADER_VALUE) {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (typeof origin === 'string') {
    const normalized = normalizeOrigin(origin);
    if (normalized && parseAllowedOrigins().has(normalized)) {
      return true;
    }
    if (host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost === host) return true;
      } catch {
        return false;
      }
    }
  }
  return false;
}

/**
 * Sliding-window rate limiter protecting Event Organizer login & first-run setup endpoints.
 */
export class EventPortalRateLimiter {
  private readonly attempts = new Map<string, number[]>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(options?: { maxAttempts?: number; windowMs?: number }) {
    this.maxAttempts = options?.maxAttempts ?? 6;
    this.windowMs = options?.windowMs ?? 15 * 60 * 1000;
  }

  public check(key: string, nowMs = Date.now()): {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
  } {
    const recent = (this.attempts.get(key) || []).filter((ts) => nowMs - ts < this.windowMs);
    if (recent.length === 0) {
      this.attempts.delete(key);
      return { allowed: true, remaining: this.maxAttempts, retryAfterSeconds: 0 };
    }
    this.attempts.set(key, recent);
    if (recent.length >= this.maxAttempts) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }
    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - recent.length),
      retryAfterSeconds: 0
    };
  }

  public recordFailure(key: string, nowMs = Date.now()): void {
    const recent = (this.attempts.get(key) || []).filter((ts) => nowMs - ts < this.windowMs);
    recent.push(nowMs);
    this.attempts.set(key, recent);
  }

  public reset(key: string): void {
    this.attempts.delete(key);
  }
}
