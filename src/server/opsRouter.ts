import express from 'express';
import QRCode from 'qrcode';
import { and, count, desc, eq, gte, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm';
import { db, getPostgresPoolStats, isPostgresConfigured } from '../db/index.ts';
import {
  bvaDuplicateCases,
  bvaLocalities,
  bvaLocalityAliases,
  bvaMemberPhotos,
  bvaMemberships,
  bvaMunicipalJurisdictions,
  bvaNamedReferralOwners,
  bvaOpsAuditLogs,
  bvaOpsTelemetryEvents,
  bvaReferralCodes,
  bvaReferralRecords,
  bvaRepresentatives,
  bvaStaffAccounts,
  bvaStaffSessions,
  bvaSupportCases,
  bvaTownsStations,
  bvaWardCorrections,
  bvaWards
} from '../db/schema.ts';
import {
  buildPublicMembershipQrUrl,
  detectReferralCodeFormat,
  evaluateThreeCharCapacity,
  isAcceptablePublicOrigin,
  isValidIndianMobileFormat,
  isValidMembershipCode,
  isValidReferralCodeFormat,
  normalizeBloodGroupCode,
  normalizeMembershipCode,
  normalizeMobileDigits,
  normalizeReferralCode,
  sanitizeCardText
} from '../utils/membershipRules.ts';
import {
  SlidingWindowRateLimiter,
  buildPhotoRouteUrl,
  getMembershipRuntimeStats,
  hashClientIp,
  verifyMobileNumberHashAsync
} from './membershipSecurity.ts';
import {
  buildTotpOtpauthUri,
  decryptMemberMobile,
  decryptMfaSecret,
  encryptMfaSecret,
  generateBase32Secret,
  generateEntityId,
  generateNamedReferralCode,
  generateRepresentativeReferralCode,
  generateSessionToken,
  hashSessionToken,
  hashStaffPassword,
  maskAddress,
  maskDateOfBirth,
  maskMobileLast4,
  validateStaffPasswordStrength,
  verifyStaffPassword,
  verifyTotpCode
} from './opsCrypto.ts';
import {
  ALL_STAFF_ROLES,
  DUPLICATE_DECISIONS,
  OpsPermission,
  SMALL_LOCALITY_PRIVACY_THRESHOLD,
  STAFF_ROLE_LABELS,
  SUPPORT_CASE_CATEGORIES,
  SUPPORT_CASE_STATUSES,
  StaffRole,
  applySmallLocalityPrivacyMask,
  getPermissionsForRole,
  hasPermission,
  isValidStaffRole,
  reconcileEnrollmentTotals
} from './opsRbac.ts';
import { ensureVerifiedWardsSeeded, invalidateLocationReferenceCache } from './wardSeed.ts';
import { createOpsMembersV7Router } from './opsMembersV7Router.ts';
import { createOpsWardsV7Router } from './opsWardsV7Router.ts';
import { createOpsAnalyticsV7Router } from './opsAnalyticsV7Router.ts';
import { createOpsEventsV7Router } from './opsEventsV7Router.ts';

interface StaffAuthContext {
  staffId: number;
  email: string;
  fullName: string;
  role: StaffRole;
  sessionId: string;
  mfaVerified: boolean;
  mfaEnabled: boolean;
}

interface OpsRequest extends express.Request {
  staff?: StaffAuthContext;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8-hour automatic expiry
const PRE_MFA_TTL_MS = 10 * 60 * 1000; // 10-minute pre-MFA challenge window
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function extractBearer(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.startsWith('bva_ops_') ? token : null;
}

function resolvePublicOrigin(req?: express.Request): string {
  const candidates: string[] = [];

  const configured = (process.env.PUBLIC_SITE_ORIGIN || process.env.APP_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (configured) candidates.push(configured);

  const vercelProdHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  if (vercelProdHost) {
    candidates.push(
      vercelProdHost.startsWith('http') ? vercelProdHost.replace(/\/+$/, '') : `https://${vercelProdHost}`
    );
  }

  const vercelHost = (process.env.VERCEL_URL || '').trim();
  if (vercelHost) {
    candidates.push(
      vercelHost.startsWith('http') ? vercelHost.replace(/\/+$/, '') : `https://${vercelHost}`
    );
  }

  if (req) {
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : typeof req.headers.host === 'string'
          ? req.headers.host.trim()
          : '';
    const forwardedProto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : 'https';
    if (forwardedHost && !forwardedHost.startsWith('localhost') && !forwardedHost.startsWith('127.0.0.1')) {
      candidates.push(`${forwardedProto}://${forwardedHost}`.replace(/\/+$/, ''));
    }
  }

  for (const candidate of candidates) {
    if (isAcceptablePublicOrigin(candidate)) {
      return candidate;
    }
  }
  return '';
}

async function writeAuditLog(params: {
  staffEmail: string;
  staffRole: string;
  actionType: string;
  targetRef: string;
  outcome: 'allowed' | 'denied';
  reasonOrCase?: string;
  metadata?: Record<string, unknown>;
  clientIp?: string;
}): Promise<void> {
  try {
    await db.insert(bvaOpsAuditLogs).values({
      staffEmail: params.staffEmail,
      staffRole: params.staffRole,
      actionType: params.actionType,
      targetRef: params.targetRef,
      outcome: params.outcome,
      reasonOrCase: (params.reasonOrCase || '').slice(0, 300),
      metadataJson: JSON.stringify(params.metadata || {}),
      ipHash: hashClientIp(params.clientIp)
    });
  } catch (err) {
    console.error('writeAuditLog failed:', err instanceof Error ? err.message : 'unknown');
  }
}

export async function recordTelemetryError(
  endpoint: string,
  statusCode: number,
  errorCode: string
): Promise<void> {
  if (!isPostgresConfigured()) return;
  try {
    await db.insert(bvaOpsTelemetryEvents).values({
      endpoint: endpoint.slice(0, 120),
      statusCode,
      errorCode: errorCode.slice(0, 64)
    });
  } catch {
    // Never cascade telemetry errors into request paths
  }
}

export function createOpsApiRouter() {
  const router = express.Router();

  const authLimiter = new SlidingWindowRateLimiter(15, 15 * 60 * 1000);
  const opsReadLimiter = new SlidingWindowRateLimiter(240, 5 * 60 * 1000);

  // Security headers for restricted operations API
  router.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Guard if PostgreSQL is not configured
  router.use((_req, res, next) => {
    if (!isPostgresConfigured()) {
      return res.status(503).json({
        code: 'DATABASE_UNAVAILABLE',
        message: 'PostgreSQL database is required for the BVA Membership Operations Centre.'
      });
    }
    return next();
  });

  // Helper: resolve bearer session (pre-MFA or MFA-verified)
  async function resolveSession(req: express.Request): Promise<StaffAuthContext | null> {
    const token = extractBearer(req);
    if (!token) return null;
    const tokenHash = hashSessionToken(token);
    const rows = await db
      .select({
        sessionId: bvaStaffSessions.sessionId,
        mfaVerified: bvaStaffSessions.mfaVerified,
        expiresAt: bvaStaffSessions.expiresAt,
        revokedAt: bvaStaffSessions.revokedAt,
        staffId: bvaStaffAccounts.id,
        email: bvaStaffAccounts.email,
        fullName: bvaStaffAccounts.fullName,
        role: bvaStaffAccounts.role,
        status: bvaStaffAccounts.status,
        mfaEnabled: bvaStaffAccounts.mfaEnabled
      })
      .from(bvaStaffSessions)
      .innerJoin(bvaStaffAccounts, eq(bvaStaffSessions.staffAccountId, bvaStaffAccounts.id))
      .where(eq(bvaStaffSessions.tokenHash, tokenHash))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    if (row.revokedAt || row.expiresAt.getTime() <= Date.now()) return null;
    if (row.status !== 'active' || !isValidStaffRole(row.role)) return null;

    return {
      staffId: row.staffId,
      email: row.email,
      fullName: row.fullName,
      role: row.role,
      sessionId: row.sessionId,
      mfaVerified: row.mfaVerified,
      mfaEnabled: row.mfaEnabled
    };
  }

  // Middleware: require fully MFA-verified active staff session
  async function requireVerifiedStaff(
    req: OpsRequest,
    res: express.Response,
    next: express.NextFunction
  ) {
    try {
      const ctx = await resolveSession(req);
      if (!ctx || !ctx.mfaVerified || !ctx.mfaEnabled) {
        return res.status(401).json({
          code: 'UNAUTHORIZED',
          message: 'Valid MFA-verified staff session required.'
        });
      }
      req.staff = ctx;
      return next();
    } catch {
      return res.status(503).json({
        code: 'AUTH_UNAVAILABLE',
        message: 'Unable to verify staff session.'
      });
    }
  }

  function requirePermission(permission: OpsPermission) {
    return async (req: OpsRequest, res: express.Response, next: express.NextFunction) => {
      const staff = req.staff;
      if (!staff) {
        return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication required.' });
      }
      if (!hasPermission(staff.role, permission)) {
        await writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'PERMISSION_DENIED',
          targetRef: `${req.method} ${req.path}`,
          outcome: 'denied',
          metadata: { requiredPermission: permission },
          clientIp: getClientIp(req)
        });
        return res.status(403).json({
          code: 'FORBIDDEN',
          message: `Your role (${STAFF_ROLE_LABELS[staff.role].en}) does not have permission for this operation.`
        });
      }
      return next();
    };
  }

  // 1. Bootstrap status (publicly reveals ONLY whether zero staff accounts exist — zero emails or secrets)
  router.get('/bootstrap-status', async (_req, res) => {
    try {
      const result = await db.select({ total: count() }).from(bvaStaffAccounts);
      const totalStaff = Number(result[0]?.total ?? 0);
      return res.status(200).json({
        needsOwnerClaim: totalStaff === 0
      });
    } catch {
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Unable to check operations centre initialization status.'
      });
    }
  });

  // 2. First-run System Owner claim (locks permanently once any staff account exists)
  router.post('/auth/claim-owner', express.json({ limit: '16kb' }), async (req, res) => {
    const clientIp = getClientIp(req);
    const rate = authLimiter.check(`claim:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many attempts. Wait and retry.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const fullName = typeof body.fullName === 'string' ? sanitizeCardText(body.fullName) : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ code: 'INVALID_EMAIL', message: 'Enter a valid official staff email address.' });
    }
    if (fullName.length < 2 || fullName.length > 80) {
      return res.status(400).json({ code: 'INVALID_NAME', message: 'Enter the System Owner full name.' });
    }
    const pwCheck = validateStaffPasswordStrength(password);
    if (!pwCheck.valid) {
      return res.status(400).json({ code: 'WEAK_PASSWORD', message: pwCheck.reason });
    }

    try {
      const mfaSecret = generateBase32Secret();
      const mfaSecretEnc = encryptMfaSecret(mfaSecret);
      const passwordHash = hashStaffPassword(password);
      const sessionToken = generateSessionToken();
      const sessionId = generateEntityId('SES');

      const created = await db.transaction(async (tx) => {
        const existing = await tx.select({ total: count() }).from(bvaStaffAccounts);
        if (Number(existing[0]?.total ?? 0) > 0) {
          return null;
        }
        const rows = await tx
          .insert(bvaStaffAccounts)
          .values({
            email,
            fullName,
            role: 'system_owner',
            passwordHash,
            mfaSecretEnc,
            mfaEnabled: false,
            status: 'active'
          })
          .returning();

        const owner = rows[0];
        await tx.insert(bvaStaffSessions).values({
          sessionId,
          staffAccountId: owner.id,
          tokenHash: hashSessionToken(sessionToken),
          mfaVerified: false,
          ipHash: hashClientIp(clientIp),
          userAgent: String(req.headers['user-agent'] || '').slice(0, 180),
          expiresAt: new Date(Date.now() + PRE_MFA_TTL_MS)
        });
        return owner;
      });

      if (!created) {
        return res.status(409).json({
          code: 'ALREADY_INITIALIZED',
          message: 'System Owner has already been claimed. Please sign in with your staff account.'
        });
      }

      const otpauthUri = buildTotpOtpauthUri(created.email, mfaSecret);
      const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 220, margin: 1 });

      await writeAuditLog({
        staffEmail: created.email,
        staffRole: 'system_owner',
        actionType: 'OWNER_ACCOUNT_CLAIMED',
        targetRef: created.email,
        outcome: 'allowed',
        reasonOrCase: 'First-run System Owner initialization',
        clientIp
      });

      return res.status(201).json({
        sessionToken,
        requiresMfaSetup: true,
        totpSecret: mfaSecret,
        otpauthUri,
        qrDataUrl,
        staff: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          role: 'system_owner' as StaffRole
        }
      });
    } catch (err) {
      console.error('claim-owner error:', err);
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Unable to initialize System Owner account.'
      });
    }
  });

  // 3. Staff password sign-in (step 1 of mandatory MFA)
  router.post('/auth/login', express.json({ limit: '16kb' }), async (req, res) => {
    const clientIp = getClientIp(req);
    const rate = authLimiter.check(`login:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.'
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return res.status(400).json({ code: 'MISSING_CREDENTIALS', message: 'Email and password are required.' });
    }

    try {
      const rows = await db
        .select()
        .from(bvaStaffAccounts)
        .where(eq(bvaStaffAccounts.email, email))
        .limit(1);

      const staff = rows[0];
      if (!staff) {
        await writeAuditLog({
          staffEmail: email,
          staffRole: 'unknown',
          actionType: 'STAFF_LOGIN_FAILED',
          targetRef: email,
          outcome: 'denied',
          reasonOrCase: 'Unknown email address',
          clientIp
        });
        return res.status(401).json({
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid staff email or password.'
        });
      }

      if (staff.status !== 'active') {
        await writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'STAFF_LOGIN_BLOCKED_SUSPENDED',
          targetRef: staff.email,
          outcome: 'denied',
          clientIp
        });
        return res.status(403).json({
          code: 'ACCOUNT_SUSPENDED',
          message: 'This staff account is currently suspended. Contact the System Owner.'
        });
      }

      if (staff.lockedUntil && staff.lockedUntil.getTime() > Date.now()) {
        const minsLeft = Math.max(1, Math.ceil((staff.lockedUntil.getTime() - Date.now()) / 60000));
        return res.status(423).json({
          code: 'ACCOUNT_LOCKED',
          message: `Account temporarily locked after repeated failed attempts. Try again in ${minsLeft} minute(s).`
        });
      }

      const validPw = verifyStaffPassword(password, staff.passwordHash);
      if (!validPw) {
        const nextFails = staff.failedLoginCount + 1;
        const lockUntil = nextFails >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MS) : null;
        await db
          .update(bvaStaffAccounts)
          .set({
            failedLoginCount: nextFails,
            lockedUntil: lockUntil,
            updatedAt: new Date()
          })
          .where(eq(bvaStaffAccounts.id, staff.id));

        await writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: lockUntil ? 'STAFF_ACCOUNT_LOCKED' : 'STAFF_LOGIN_FAILED',
          targetRef: staff.email,
          outcome: 'denied',
          reasonOrCase: `Failed password attempt #${nextFails}`,
          clientIp
        });

        return res.status(401).json({
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid staff email or password.'
        });
      }

      // Password verified — reset failure count and issue short-lived pre-MFA session
      await db
        .update(bvaStaffAccounts)
        .set({ failedLoginCount: 0, lockedUntil: null, updatedAt: new Date() })
        .where(eq(bvaStaffAccounts.id, staff.id));

      const sessionToken = generateSessionToken();
      const sessionId = generateEntityId('SES');
      await db.insert(bvaStaffSessions).values({
        sessionId,
        staffAccountId: staff.id,
        tokenHash: hashSessionToken(sessionToken),
        mfaVerified: false,
        ipHash: hashClientIp(clientIp),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 180),
        expiresAt: new Date(Date.now() + PRE_MFA_TTL_MS)
      });

      const responsePayload: Record<string, unknown> = {
        sessionToken,
        requiresMfaSetup: !staff.mfaEnabled,
        staff: {
          id: staff.id,
          email: staff.email,
          fullName: staff.fullName,
          role: staff.role
        }
      };

      // Only reveal TOTP QR enrollment when MFA is not yet completed
      if (!staff.mfaEnabled) {
        const mfaSecret = decryptMfaSecret(staff.mfaSecretEnc);
        const otpauthUri = buildTotpOtpauthUri(staff.email, mfaSecret);
        responsePayload.totpSecret = mfaSecret;
        responsePayload.otpauthUri = otpauthUri;
        responsePayload.qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 220, margin: 1 });
      }

      return res.status(200).json(responsePayload);
    } catch (err) {
      console.error('ops login error:', err);
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Staff authentication service is temporarily unavailable.'
      });
    }
  });

  // 4. Mandatory 6-digit TOTP MFA verification (step 2)
  router.post('/auth/verify-mfa', express.json({ limit: '8kb' }), async (req, res) => {
    const clientIp = getClientIp(req);
    const rate = authLimiter.check(`mfa:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many MFA verification attempts.' });
    }

    try {
      const ctx = await resolveSession(req);
      if (!ctx) {
        return res.status(401).json({
          code: 'SESSION_EXPIRED',
          message: 'Your sign-in session expired. Please sign in again.'
        });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const totpCode = typeof body.code === 'string' ? body.code.trim() : '';

      const staffRows = await db
        .select()
        .from(bvaStaffAccounts)
        .where(eq(bvaStaffAccounts.id, ctx.staffId))
        .limit(1);
      const staff = staffRows[0];
      if (!staff || staff.status !== 'active') {
        return res.status(403).json({ code: 'ACCOUNT_INACTIVE', message: 'Staff account is inactive.' });
      }

      const secret = decryptMfaSecret(staff.mfaSecretEnc);
      if (!verifyTotpCode(secret, totpCode, 1)) {
        await writeAuditLog({
          staffEmail: staff.email,
          staffRole: staff.role,
          actionType: 'STAFF_MFA_FAILED',
          targetRef: ctx.sessionId,
          outcome: 'denied',
          clientIp
        });
        return res.status(401).json({
          code: 'INVALID_MFA_CODE',
          message: 'The 6-digit authenticator code did not match. Check your device clock and try again.'
        });
      }

      const now = new Date();
      const newExpiry = new Date(Date.now() + SESSION_TTL_MS);

      await db.transaction(async (tx) => {
        await tx
          .update(bvaStaffSessions)
          .set({ mfaVerified: true, expiresAt: newExpiry })
          .where(eq(bvaStaffSessions.sessionId, ctx.sessionId));
        await tx
          .update(bvaStaffAccounts)
          .set({ mfaEnabled: true, lastLoginAt: now, updatedAt: now })
          .where(eq(bvaStaffAccounts.id, staff.id));
      });

      await writeAuditLog({
        staffEmail: staff.email,
        staffRole: staff.role,
        actionType: 'STAFF_LOGIN_VERIFIED',
        targetRef: ctx.sessionId,
        outcome: 'allowed',
        reasonOrCase: !staff.mfaEnabled ? 'MFA enrolled and session verified' : 'MFA session verified',
        clientIp
      });

      const role = staff.role as StaffRole;
      return res.status(200).json({
        verified: true,
        expiresAt: newExpiry.toISOString(),
        staff: {
          id: staff.id,
          email: staff.email,
          fullName: staff.fullName,
          role,
          roleLabel: STAFF_ROLE_LABELS[role],
          permissions: getPermissionsForRole(role)
        }
      });
    } catch (err) {
      console.error('verify-mfa error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to verify MFA right now.' });
    }
  });

  // 5. Current verified staff session info
  router.get('/auth/me', requireVerifiedStaff, (req: OpsRequest, res) => {
    const staff = req.staff!;
    return res.status(200).json({
      staff: {
        id: staff.staffId,
        email: staff.email,
        fullName: staff.fullName,
        role: staff.role,
        roleLabel: STAFF_ROLE_LABELS[staff.role],
        permissions: getPermissionsForRole(staff.role)
      }
    });
  });

  // 6. Sign out (revokes server session immediately)
  router.post('/auth/logout', async (req, res) => {
    try {
      const ctx = await resolveSession(req);
      if (ctx) {
        await db
          .update(bvaStaffSessions)
          .set({ revokedAt: new Date() })
          .where(eq(bvaStaffSessions.sessionId, ctx.sessionId));
        await writeAuditLog({
          staffEmail: ctx.email,
          staffRole: ctx.role,
          actionType: 'STAFF_LOGOUT',
          targetRef: ctx.sessionId,
          outcome: 'allowed',
          clientIp: getClientIp(req)
        });
      }
    } catch {
      // Idempotent logout
    }
    return res.status(200).json({ ok: true });
  });

  // Rate limit authenticated ops endpoints
  router.use((req, res, next) => {
    const rate = opsReadLimiter.check(`ops:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many operations requests.' });
    }
    return next();
  });

  // 7. OVERVIEW DASHBOARD (Real Cloud SQL Aggregates Only — Zero Invented Metrics)
  router.get('/overview', requireVerifiedStaff, requirePermission('overview:read'), async (req: OpsRequest, res) => {
    try {
      await ensureVerifiedWardsSeeded();
      const fromRaw = typeof req.query.from === 'string' ? req.query.from.trim() : '';
      const toRaw = typeof req.query.to === 'string' ? req.query.to.trim() : '';

      const dateFilters = [];
      if (fromRaw) {
        const dt = new Date(`${fromRaw}T00:00:00.000Z`);
        if (!Number.isNaN(dt.getTime())) dateFilters.push(gte(bvaMemberships.issuedAt, dt));
      }
      if (toRaw) {
        const dt = new Date(`${toRaw}T23:59:59.999Z`);
        if (!Number.isNaN(dt.getTime())) dateFilters.push(lte(bvaMemberships.issuedAt, dt));
      }
      const whereDate = dateFilters.length > 0 ? and(...dateFilters) : undefined;

      const dbStart = Date.now();
      await db.execute(sql`SELECT 1`);
      const dbLatencyMs = Date.now() - dbStart;

      // Single-pass conditional aggregation over bva_memberships (eliminates 3x full scans on 500k+ rows)
      const [
        membershipAggRes,
        pendingDuplicatesRes,
        openSupportRes,
        recentErrorsRes,
        activeRepsRes,
        activeNamedRes
      ] = await Promise.all([
        db
          .select({
            totalIssued: count(),
            active: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} = 'active')`,
            cancelledOrRevoked: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.recordStatus} <> 'active')`,
            repCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.primaryEnrollmentSource} = 'WARD_REPRESENTATIVE')`,
            memberReferralCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.primaryEnrollmentSource} = 'MEMBER_REFERRAL')`,
            namedPersonReferralCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.primaryEnrollmentSource} = 'NAMED_PERSON_REFERRAL')`,
            directCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.primaryEnrollmentSource} NOT IN ('WARD_REPRESENTATIVE', 'MEMBER_REFERRAL', 'NAMED_PERSON_REFERRAL'))`,
            wardVerifiedCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.wardVerificationStatus} IN ('verified', 'confirmed_by_applicant'))`,
            wardUnconfirmedCount: sql<number>`COUNT(*) FILTER (WHERE ${bvaMemberships.wardVerificationStatus} NOT IN ('verified', 'confirmed_by_applicant'))`
          })
          .from(bvaMemberships)
          .where(whereDate),
        db
          .select({ total: count() })
          .from(bvaDuplicateCases)
          .where(eq(bvaDuplicateCases.status, 'pending')),
        db
          .select({ total: count() })
          .from(bvaSupportCases)
          .where(sql`${bvaSupportCases.status} IN ('open', 'in_progress', 'waiting_for_member')`),
        db
          .select({ total: count() })
          .from(bvaOpsTelemetryEvents)
          .where(gte(bvaOpsTelemetryEvents.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))),
        db
          .select({ total: count() })
          .from(bvaRepresentatives)
          .where(eq(bvaRepresentatives.referralCodeStatus, 'active')),
        db
          .select({ total: count() })
          .from(bvaNamedReferralOwners)
          .where(eq(bvaNamedReferralOwners.status, 'active'))
      ]);

      const agg = membershipAggRes[0];
      const totalIssued = Number(agg?.totalIssued ?? 0);
      const active = Number(agg?.active ?? 0);
      const cancelledOrRevoked = Number(agg?.cancelledOrRevoked ?? 0);
      const directCount = Number(agg?.directCount ?? 0);
      const repCount = Number(agg?.repCount ?? 0);
      const memberReferralCount = Number(agg?.memberReferralCount ?? 0);
      const namedPersonReferralCount = Number(agg?.namedPersonReferralCount ?? 0);
      const wardVerifiedCount = Number(agg?.wardVerifiedCount ?? 0);
      const wardUnconfirmedCount = Number(agg?.wardUnconfirmedCount ?? 0);

      const reconciliation = reconcileEnrollmentTotals({
        totalIssued,
        directCount,
        repCount,
        memberReferralCount,
        namedPersonReferralCount
      });

      const publicOrigin = resolvePublicOrigin(req);

      return res.status(200).json({
        generatedAt: new Date().toISOString(),
        filters: { from: fromRaw || null, to: toRaw || null },
        metrics: {
          totalIssued,
          active,
          cancelledOrRevoked,
          directCount,
          repCount,
          memberReferralCount,
          namedPersonReferralCount,
          wardVerifiedCount,
          wardUnconfirmedCount,
          pendingDuplicates: Number(pendingDuplicatesRes[0]?.total ?? 0),
          openSupportCases: Number(openSupportRes[0]?.total ?? 0),
          failedEvents24h: Number(recentErrorsRes[0]?.total ?? 0),
          activeRepresentatives: Number(activeRepsRes[0]?.total ?? 0),
          activeNamedReferralOwners: Number(activeNamedRes[0]?.total ?? 0)
        },
        reconciliation,
        healthSnapshot: {
          databaseConnected: true,
          dbLatencyMs,
          publicOriginConfigured: Boolean(publicOrigin)
        }
      });
    } catch (err) {
      console.error('ops overview error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load dashboard metrics.' });
    }
  });

  // 8. MEMBERSHIP RECORDS — Exact Membership Code, Mobile Number, or Support Case Lookup ONLY (No Bulk Browsing)
  router.get('/members/lookup', requireVerifiedStaff, requirePermission('members:lookup'), async (req: OpsRequest, res) => {
    const rawCode = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const rawMobile = typeof req.query.mobile === 'string' ? req.query.mobile.trim() : '';
    const supportCaseRef = typeof req.query.supportCase === 'string' ? req.query.supportCase.trim().toUpperCase() : '';

    try {
      let targetCode = '';
      if (rawCode) {
        targetCode = normalizeMembershipCode(rawCode);
        if (!isValidMembershipCode(targetCode)) {
          return res.status(400).json({
            code: 'INVALID_CODE',
            message: 'Enter a complete valid BVA membership number (e.g. BVA-XXXXX or legacy 20-character BVA code).'
          });
        }
      } else if (rawMobile) {
        if (!isValidIndianMobileFormat(rawMobile)) {
          return res.status(400).json({
            code: 'INVALID_MOBILE',
            message: 'Enter a valid 10-digit Indian mobile number.'
          });
        }
        const cleanMob = normalizeMobileDigits(rawMobile);
        const candidates = await db
          .select({
            membershipCode: bvaMemberships.membershipCode,
            mobileNumberHash: bvaMemberships.mobileNumberHash
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.mobileLast4, cleanMob.slice(-4)))
          .orderBy(desc(bvaMemberships.issuedAt))
          .limit(40);
        for (const cand of candidates) {
          if (await verifyMobileNumberHashAsync(cleanMob, cand.mobileNumberHash)) {
            targetCode = cand.membershipCode;
            break;
          }
        }
        if (!targetCode) {
          return res.status(404).json({
            code: 'NOT_FOUND',
            message: 'No membership record matches that 10-digit mobile number.'
          });
        }
      } else if (supportCaseRef) {
        const caseRows = await db
          .select({ membershipCodeRef: bvaSupportCases.membershipCodeRef })
          .from(bvaSupportCases)
          .where(eq(bvaSupportCases.caseNumber, supportCaseRef))
          .limit(1);
        if (!caseRows[0]?.membershipCodeRef) {
          return res.status(404).json({
            code: 'NOT_FOUND',
            message: 'No membership record is linked to that support case number.'
          });
        }
        targetCode = caseRows[0].membershipCodeRef;
      } else {
        return res.status(400).json({
          code: 'EXACT_IDENTIFIER_REQUIRED',
          message: 'Unrestricted member browsing is disabled. Provide an exact membership number, 10-digit mobile number, or support case ID.'
        });
      }

      const rows = await db
        .select()
        .from(bvaMemberships)
        .where(eq(bvaMemberships.membershipCode, targetCode))
        .limit(1);

      const member = rows[0];
      if (!member) {
        return res.status(404).json({
          code: 'NOT_FOUND',
          message: 'No membership record matches this membership number.'
        });
      }

      const [wardCorrections, repRows, namedRows, relatedSupport, relatedDuplicates] = await Promise.all([
        db
          .select()
          .from(bvaWardCorrections)
          .where(eq(bvaWardCorrections.membershipCode, member.membershipCode))
          .orderBy(desc(bvaWardCorrections.correctedAt))
          .limit(20),
        member.referrerRepresentativeId
          ? db
              .select({
                repId: bvaRepresentatives.repId,
                fullName: bvaRepresentatives.fullName,
                roleType: bvaRepresentatives.roleType,
                assignedWardNumber: bvaRepresentatives.assignedWardNumber,
                referralCode: bvaRepresentatives.referralCode
              })
              .from(bvaRepresentatives)
              .where(eq(bvaRepresentatives.repId, member.referrerRepresentativeId))
              .limit(1)
          : Promise.resolve([]),
        member.referrerNamedOwnerId
          ? db
              .select({
                namedOwnerId: bvaNamedReferralOwners.namedOwnerId,
                fullName: bvaNamedReferralOwners.fullName,
                roleCategory: bvaNamedReferralOwners.roleCategory,
                activeReferralCode: bvaNamedReferralOwners.activeReferralCode
              })
              .from(bvaNamedReferralOwners)
              .where(eq(bvaNamedReferralOwners.namedOwnerId, member.referrerNamedOwnerId))
              .limit(1)
          : Promise.resolve([]),
        db
          .select({
            caseNumber: bvaSupportCases.caseNumber,
            category: bvaSupportCases.category,
            status: bvaSupportCases.status,
            updatedAt: bvaSupportCases.updatedAt
          })
          .from(bvaSupportCases)
          .where(eq(bvaSupportCases.membershipCodeRef, member.membershipCode))
          .orderBy(desc(bvaSupportCases.updatedAt))
          .limit(10),
        db
          .select()
          .from(bvaDuplicateCases)
          .where(
            sql`${bvaDuplicateCases.primaryMembershipCode} = ${member.membershipCode} OR ${bvaDuplicateCases.relatedMembershipCode} = ${member.membershipCode}`
          )
          .orderBy(desc(bvaDuplicateCases.createdAt))
          .limit(10)
      ]);

      await writeAuditLog({
        staffEmail: req.staff!.email,
        staffRole: req.staff!.role,
        actionType: 'MEMBER_RECORD_LOOKUP',
        targetRef: member.membershipCode,
        outcome: 'allowed',
        reasonOrCase: supportCaseRef ? `Support case ${supportCaseRef}` : 'Exact code lookup',
        clientIp: getClientIp(req)
      });

      const origin = resolvePublicOrigin(req);
      const canSeePii = hasPermission(req.staff!.role, 'members:reveal_pii');
      const decryptedMobile = canSeePii ? decryptMemberMobile(member.mobileNumberEncrypted) : null;

      return res.status(200).json({
        record: {
          membershipCode: member.membershipCode,
          fullName: member.fullName,
          bloodGroup: member.bloodGroup || null,
          stationTown: member.stationTown || member.locality,
          locality: member.locality,
          pinCode: member.pinCode || '',
          cardLanguage: member.cardLanguage,
          recordStatus: member.recordStatus,
          qrTokenVersion: member.qrTokenVersion,
          qrStatus: member.qrStatus,
          qrUrl: origin ? buildPublicMembershipQrUrl(origin, member.membershipCode) : '',
          photoUrl: buildPhotoRouteUrl(member.photoObjectKey),
          issuedAt: member.issuedAt.toISOString(),
          updatedAt: member.updatedAt.toISOString(),
          hasLinkedGoogleAccount: Boolean(member.ownerFirebaseUid),
          // Authorized staff see full decrypted mobile; masked fallback for legacy rows or restricted roles
          mobileNumber: decryptedMobile,
          mobileMasked: maskMobileLast4(member.mobileLast4),
          dobMasked: maskDateOfBirth(member.dateOfBirth),
          addressMasked: maskAddress(member.address),
          piiRevealed: false,
          // Distinct residential ward vs referral attribution
          residentialWardId: member.residentialWardId,
          residentialWardNumber: member.residentialWardNumber,
          wardJurisdiction: member.wardJurisdiction,
          wardBoundaryVersion: member.wardBoundaryVersion,
          wardVerificationStatus: member.wardVerificationStatus,
          primaryEnrollmentSource: member.primaryEnrollmentSource,
          referralCodeUsed: member.referralCodeUsed,
          referrerMemberCode: member.referrerMemberCode,
          referrerRepresentative: repRows[0] || null,
          referrerNamedOwner: namedRows[0] || null
        },
        wardCorrections,
        relatedSupport,
        relatedDuplicates
      });
    } catch (err) {
      console.error('ops member lookup error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to look up membership record.' });
    }
  });

  // 9. Audited PII Reveal (requires explicit permission + logged reason)
  router.post(
    '/members/:code/reveal-pii',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('members:reveal_pii'),
    async (req: OpsRequest, res) => {
      const code = normalizeMembershipCode(String(req.params.code || ''));
      const reason = sanitizeCardText(String(req.body?.reason || ''));
      if (!isValidMembershipCode(code)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership number.' });
      }
      if (reason.length < 8) {
        return res.status(400).json({
          code: 'REASON_REQUIRED',
          message: 'Enter a clear operational reason or support case reference (at least 8 characters).'
        });
      }

      try {
        const rows = await db
          .select({
            membershipCode: bvaMemberships.membershipCode,
            dateOfBirth: bvaMemberships.dateOfBirth,
            address: bvaMemberships.address,
            mobileLast4: bvaMemberships.mobileLast4,
            mobileNumberEncrypted: bvaMemberships.mobileNumberEncrypted
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, code))
          .limit(1);

        const row = rows[0];
        if (!row) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'MEMBER_PII_REVEALED',
          targetRef: code,
          outcome: 'allowed',
          reasonOrCase: reason,
          clientIp: getClientIp(req)
        });

        const decryptedMobile = decryptMemberMobile(row.mobileNumberEncrypted);
        return res.status(200).json({
          membershipCode: row.membershipCode,
          dateOfBirth: row.dateOfBirth,
          address: row.address,
          mobileNumber: decryptedMobile,
          mobileNote: decryptedMobile || `Legacy record — masked (${maskMobileLast4(row.mobileLast4)})`
        });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to retrieve protected details.' });
      }
    }
  );

  // 10. Approved Member Detail Correction
  router.patch(
    '/members/:code/details',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('members:edit_details'),
    async (req: OpsRequest, res) => {
      const code = normalizeMembershipCode(String(req.params.code || ''));
      if (!isValidMembershipCode(code)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership number.' });
      }
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const reason = sanitizeCardText(String(body.reason || ''));
      if (reason.length < 8) {
        return res.status(400).json({
          code: 'REASON_REQUIRED',
          message: 'Provide an approved correction reason or support case ID (at least 8 characters).'
        });
      }

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      const changedFields: string[] = [];

      if (typeof body.fullName === 'string' && sanitizeCardText(body.fullName).length >= 2) {
        updates.fullName = sanitizeCardText(body.fullName).slice(0, 64);
        changedFields.push('fullName');
      }
      if (typeof body.locality === 'string' && sanitizeCardText(body.locality).length >= 2) {
        updates.locality = sanitizeCardText(body.locality).slice(0, 54);
        changedFields.push('locality');
      }
      if (typeof body.address === 'string' && sanitizeCardText(body.address).length >= 8) {
        updates.address = sanitizeCardText(body.address).slice(0, 180);
        changedFields.push('address');
      }
      if (body.cardLanguage === 'mr' || body.cardLanguage === 'en' || body.cardLanguage === 'hi') {
        updates.cardLanguage = body.cardLanguage;
        changedFields.push('cardLanguage');
      }
      if (body.bloodGroup !== undefined) {
        const nextBg =
          body.bloodGroup === '' || body.bloodGroup === null
            ? null
            : normalizeBloodGroupCode(body.bloodGroup);
        if (body.bloodGroup !== '' && body.bloodGroup !== null && !nextBg) {
          return res.status(400).json({
            code: 'VALIDATION_ERROR',
            message: 'Select a valid blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).'
          });
        }
        updates.bloodGroup = nextBg;
        changedFields.push('bloodGroup');
      }

      if (changedFields.length === 0) {
        return res.status(400).json({ code: 'NO_CHANGES', message: 'No valid field updates were supplied.' });
      }

      try {
        const updated = await db
          .update(bvaMemberships)
          .set(updates)
          .where(eq(bvaMemberships.membershipCode, code))
          .returning({ membershipCode: bvaMemberships.membershipCode });

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'MEMBER_DETAILS_CORRECTED',
          targetRef: code,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: { changedFields },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true, changedFields });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update member details.' });
      }
    }
  );

  // 11. Card & QR Operations (Reissue / Revoke / Restore QR without EVER changing membershipCode)
  router.post(
    '/members/:code/qr-action',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('members:card_qr_ops'),
    async (req: OpsRequest, res) => {
      const code = normalizeMembershipCode(String(req.params.code || ''));
      const action = typeof req.body?.action === 'string' ? req.body.action : '';
      const reason = sanitizeCardText(String(req.body?.reason || ''));

      if (!isValidMembershipCode(code)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership number.' });
      }
      if (!['reissue', 'revoke', 'restore'].includes(action)) {
        return res.status(400).json({ code: 'INVALID_ACTION', message: 'Action must be reissue, revoke, or restore.' });
      }
      if (reason.length < 8) {
        return res.status(400).json({ code: 'REASON_REQUIRED', message: 'Provide an operational reason (min 8 chars).' });
      }

      try {
        const rows = await db
          .select({
            membershipCode: bvaMemberships.membershipCode,
            recordStatus: bvaMemberships.recordStatus,
            qrTokenVersion: bvaMemberships.qrTokenVersion,
            qrStatus: bvaMemberships.qrStatus
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, code))
          .limit(1);

        const existing = rows[0];
        if (!existing) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        const nextVersion = action === 'reissue' ? existing.qrTokenVersion + 1 : existing.qrTokenVersion;
        const nextQrStatus = action === 'revoke' ? 'revoked' : 'active';

        await db
          .update(bvaMemberships)
          .set({
            qrTokenVersion: nextVersion,
            qrStatus: nextQrStatus,
            updatedAt: new Date()
          })
          .where(eq(bvaMemberships.membershipCode, code));

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: `CARD_QR_${action.toUpperCase()}`,
          targetRef: code,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: {
            previousQrVersion: existing.qrTokenVersion,
            nextQrVersion: nextVersion,
            nextQrStatus
          },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({
          ok: true,
          membershipCode: code,
          qrTokenVersion: nextVersion,
          qrStatus: nextQrStatus
        });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update QR status.' });
      }
    }
  );

  // 12. Cancel Membership Record (preserves immutable audit trail)
  router.post(
    '/members/:code/cancel',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('members:cancel'),
    async (req: OpsRequest, res) => {
      const code = normalizeMembershipCode(String(req.params.code || ''));
      const reason = sanitizeCardText(String(req.body?.reason || ''));
      if (!isValidMembershipCode(code)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership number.' });
      }
      if (reason.length < 8) {
        return res.status(400).json({ code: 'REASON_REQUIRED', message: 'Provide a cancellation reason (min 8 chars).' });
      }

      try {
        const updated = await db.transaction(async (tx) => {
          const rows = await tx
            .update(bvaMemberships)
            .set({ recordStatus: 'cancelled', qrStatus: 'revoked', updatedAt: new Date() })
            .where(eq(bvaMemberships.membershipCode, code))
            .returning({ membershipCode: bvaMemberships.membershipCode });

          if (rows[0]) {
            await tx
              .update(bvaReferralCodes)
              .set({ status: 'suspended', updatedAt: new Date() })
              .where(eq(bvaReferralCodes.code, code));
          }
          return rows;
        });

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'MEMBER_RECORD_CANCELLED',
          targetRef: code,
          outcome: 'allowed',
          reasonOrCase: reason,
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true, membershipCode: code, recordStatus: 'cancelled' });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to cancel membership record.' });
      }
    }
  );

  // 13. Audited Residential Ward Correction (Preserves Full History in bva_ward_corrections)
  router.post(
    '/members/:code/correct-ward',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('wards:correct_member_ward'),
    async (req: OpsRequest, res) => {
      const code = normalizeMembershipCode(String(req.params.code || ''));
      const newWardId = typeof req.body?.newWardId === 'string' ? req.body.newWardId.trim() : '';
      const reason = sanitizeCardText(String(req.body?.reason || ''));

      if (!isValidMembershipCode(code)) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid membership number.' });
      }
      if (!newWardId || reason.length < 8) {
        return res.status(400).json({
          code: 'INVALID_INPUT',
          message: 'Select a verified ward and provide an audit reason (at least 8 characters).'
        });
      }

      try {
        await ensureVerifiedWardsSeeded();
        const [memberRows, wardRows] = await Promise.all([
          db.select().from(bvaMemberships).where(eq(bvaMemberships.membershipCode, code)).limit(1),
          db.select().from(bvaWards).where(eq(bvaWards.wardId, newWardId)).limit(1)
        ]);

        const member = memberRows[0];
        const ward = wardRows[0];
        if (!member) return res.status(404).json({ code: 'NOT_FOUND', message: 'Membership record not found.' });
        if (!ward) return res.status(404).json({ code: 'WARD_NOT_FOUND', message: 'Selected official ward does not exist.' });

        await db.transaction(async (tx) => {
          await tx
            .update(bvaMemberships)
            .set({
              residentialWardId: ward.wardId,
              residentialWardNumber: ward.wardNumber,
              wardJurisdiction: ward.jurisdiction,
              wardBoundaryVersion: ward.boundaryVersion,
              wardVerificationStatus: ward.verificationStatus === 'verified' ? 'verified' : 'unconfirmed',
              updatedAt: new Date()
            })
            .where(eq(bvaMemberships.membershipCode, code));

          await tx.insert(bvaWardCorrections).values({
            membershipCode: code,
            previousWardId: member.residentialWardId,
            previousWardNumber: member.residentialWardNumber,
            newWardId: ward.wardId,
            newWardNumber: ward.wardNumber,
            boundaryVersion: ward.boundaryVersion,
            reason,
            staffEmail: req.staff!.email,
            staffRole: req.staff!.role
          });
        });

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'MEMBER_WARD_CORRECTED',
          targetRef: code,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: {
            previousWardNumber: member.residentialWardNumber,
            newWardNumber: ward.wardNumber,
            boundaryVersion: ward.boundaryVersion
          },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({
          ok: true,
          residentialWardId: ward.wardId,
          residentialWardNumber: ward.wardNumber,
          boundaryVersion: ward.boundaryVersion
        });
      } catch (err) {
        console.error('correct-ward error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to save ward correction.' });
      }
    }
  );

  // 14. WARD DIRECTORY + AGGREGATE COUNTS WITH SMALL-LOCALITY PRIVACY SUPPRESSION (< 5)
  router.get('/wards', requireVerifiedStaff, requirePermission('wards:read'), async (_req, res) => {
    try {
      await ensureVerifiedWardsSeeded();
      const [
        wards,
        wardSourceCounts,
        unconfirmedRes,
        recentCorrections,
        jurisdictionCountRes,
        townCountRes,
        localityCountRes,
        aliasCountRes
      ] = await Promise.all([
        db.select().from(bvaWards).orderBy(bvaWards.wardNumber),
        db
          .select({
            wardNumber: bvaMemberships.residentialWardNumber,
            source: bvaMemberships.primaryEnrollmentSource,
            total: count()
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.recordStatus, 'active'))
          .groupBy(bvaMemberships.residentialWardNumber, bvaMemberships.primaryEnrollmentSource),
        db
          .select({ total: count() })
          .from(bvaMemberships)
          .where(and(eq(bvaMemberships.recordStatus, 'active'), isNull(bvaMemberships.residentialWardNumber))),
        db.select().from(bvaWardCorrections).orderBy(desc(bvaWardCorrections.correctedAt)).limit(25),
        db.select({ total: count() }).from(bvaMunicipalJurisdictions),
        db.select({ total: count() }).from(bvaTownsStations),
        db.select({ total: count() }).from(bvaLocalities),
        db.select({ total: count() }).from(bvaLocalityAliases)
      ]);

      const countMap = new Map<
        number,
        { total: number; direct: number; rep: number; memberReferral: number; namedReferral: number }
      >();

      for (const row of wardSourceCounts) {
        if (row.wardNumber === null) continue;
        const entry = countMap.get(row.wardNumber) || {
          total: 0,
          direct: 0,
          rep: 0,
          memberReferral: 0,
          namedReferral: 0
        };
        const n = Number(row.total);
        entry.total += n;
        if (row.source === 'WARD_REPRESENTATIVE') entry.rep += n;
        else if (row.source === 'MEMBER_REFERRAL') entry.memberReferral += n;
        else if (row.source === 'NAMED_PERSON_REFERRAL') entry.namedReferral += n;
        else entry.direct += n;
        countMap.set(row.wardNumber, entry);
      }

      const wardRows = wards.map((w) => {
        const stats = countMap.get(w.wardNumber) || {
          total: 0,
          direct: 0,
          rep: 0,
          memberReferral: 0,
          namedReferral: 0
        };
        const maskedTotal = applySmallLocalityPrivacyMask(stats.total, SMALL_LOCALITY_PRIVACY_THRESHOLD);
        return {
          ...w,
          memberCountDisplay: maskedTotal.display,
          suppressed: maskedTotal.suppressed,
          directDisplay: applySmallLocalityPrivacyMask(stats.direct, SMALL_LOCALITY_PRIVACY_THRESHOLD).display,
          repDisplay: applySmallLocalityPrivacyMask(stats.rep, SMALL_LOCALITY_PRIVACY_THRESHOLD).display,
          memberReferralDisplay: applySmallLocalityPrivacyMask(
            stats.memberReferral,
            SMALL_LOCALITY_PRIVACY_THRESHOLD
          ).display,
          namedReferralDisplay: applySmallLocalityPrivacyMask(
            stats.namedReferral,
            SMALL_LOCALITY_PRIVACY_THRESHOLD
          ).display
        };
      });

      return res.status(200).json({
        privacyThreshold: SMALL_LOCALITY_PRIVACY_THRESHOLD,
        unconfirmedResidentialWardCount: Number(unconfirmedRes[0]?.total ?? 0),
        locationHierarchySummary: {
          jurisdictions: Number(jurisdictionCountRes[0]?.total ?? 0),
          towns: Number(townCountRes[0]?.total ?? 0),
          localities: Number(localityCountRes[0]?.total ?? 0),
          aliases: Number(aliasCountRes[0]?.total ?? 0)
        },
        wards: wardRows,
        recentCorrections
      });
    } catch (err) {
      console.error('ops wards error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load ward directory.' });
    }
  });

  router.post(
    '/wards',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('wards:manage'),
    async (req: OpsRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const wardNumber = Number(body.wardNumber);
      const jurisdiction = sanitizeCardText(String(body.jurisdiction || 'VVCMC')).slice(0, 24) || 'VVCMC';
      const wardNameEn = sanitizeCardText(String(body.wardNameEn || '')).slice(0, 120);
      const wardNameMr = sanitizeCardText(String(body.wardNameMr || wardNameEn)).slice(0, 120);
      const wardNameHi = sanitizeCardText(String(body.wardNameHi || wardNameEn)).slice(0, 120);
      const assemblyConstituency = sanitizeCardText(String(body.assemblyConstituency || '')).slice(0, 80);
      const boundaryVersion = sanitizeCardText(String(body.boundaryVersion || 'VVCMC-2026-v1')).slice(0, 48);
      const effectiveDate = sanitizeCardText(String(body.effectiveDate || '2026-01-17')).slice(0, 24);
      const sourceDocument = sanitizeCardText(
        String(body.sourceDocument || 'Official Municipal Ward Gazette')
      ).slice(0, 180);
      const verificationStatus = body.verificationStatus === 'provisional' ? 'provisional' : 'verified';

      if (!Number.isInteger(wardNumber) || wardNumber < 1 || wardNumber > 999 || wardNameEn.length < 2) {
        return res.status(400).json({
          code: 'INVALID_WARD',
          message: 'Provide a valid municipal ward number (1–999) and official ward name.'
        });
      }

      const wardId = `${jurisdiction.toUpperCase()}-W${String(wardNumber).padStart(2, '0')}`;

      try {
        await db
          .insert(bvaWards)
          .values({
            wardId,
            jurisdiction: jurisdiction.toUpperCase(),
            wardNumber,
            wardNameEn,
            wardNameMr,
            wardNameHi,
            assemblyConstituency,
            boundaryVersion,
            effectiveDate,
            sourceDocument,
            verificationStatus,
            updatedAt: new Date()
          })
          .onConflictDoUpdate({
            target: bvaWards.wardId,
            set: {
              wardNameEn,
              wardNameMr,
              wardNameHi,
              assemblyConstituency,
              boundaryVersion,
              effectiveDate,
              sourceDocument,
              verificationStatus,
              updatedAt: new Date()
            }
          });

        invalidateLocationReferenceCache();

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'WARD_DIRECTORY_UPSERTED',
          targetRef: wardId,
          outcome: 'allowed',
          metadata: { wardNumber, boundaryVersion, verificationStatus },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true, wardId });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to save ward entry.' });
      }
    }
  );

  // 15. NAGARSEVAK & AUTHORIZED WARD REPRESENTATIVES + W0XX-XXXX REFERRAL CODES
  router.get('/representatives', requireVerifiedStaff, requirePermission('reps:read'), async (_req, res) => {
    try {
      await ensureVerifiedWardsSeeded();
      const [reps, attributionCounts] = await Promise.all([
        db.select().from(bvaRepresentatives).orderBy(bvaRepresentatives.assignedWardNumber, bvaRepresentatives.fullName),
        db
          .select({
            repId: bvaReferralRecords.referringRepId,
            total: count()
          })
          .from(bvaReferralRecords)
          .where(eq(bvaReferralRecords.referralType, 'WARD_REPRESENTATIVE'))
          .groupBy(bvaReferralRecords.referringRepId)
      ]);

      const countByRep = new Map<string, number>();
      for (const row of attributionCounts) {
        if (row.repId) countByRep.set(row.repId, Number(row.total));
      }

      return res.status(200).json({
        representatives: reps.map((rep) => ({
          ...rep,
          historicalAttributedMembers: countByRep.get(rep.repId) ?? 0
        }))
      });
    } catch {
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load representatives.' });
    }
  });

  router.post(
    '/representatives',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('reps:manage'),
    async (req: OpsRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const fullName = sanitizeCardText(String(body.fullName || '')).slice(0, 80);
      const roleType =
        body.roleType === 'AUTHORIZED_WARD_REPRESENTATIVE'
          ? 'AUTHORIZED_WARD_REPRESENTATIVE'
          : 'ELECTED_NAGARSEVAK';
      const officeTitle = sanitizeCardText(
        String(
          body.officeTitle ||
            (roleType === 'ELECTED_NAGARSEVAK' ? 'Elected Nagarsevak (VVCMC)' : 'Authorized Ward Representative')
        )
      ).slice(0, 96);
      const assignedWardId = sanitizeCardText(String(body.assignedWardId || ''));
      const termStart = sanitizeCardText(String(body.termStart || '2026-01-17')).slice(0, 24);
      const termEnd = body.termEnd ? sanitizeCardText(String(body.termEnd)).slice(0, 24) : null;

      if (fullName.length < 2 || !assignedWardId) {
        return res.status(400).json({
          code: 'INVALID_REPRESENTATIVE',
          message: 'Provide full name and select an official assigned ward.'
        });
      }

      try {
        await ensureVerifiedWardsSeeded();
        const wardRows = await db.select().from(bvaWards).where(eq(bvaWards.wardId, assignedWardId)).limit(1);
        const ward = wardRows[0];
        if (!ward) {
          return res.status(404).json({ code: 'WARD_NOT_FOUND', message: 'Assigned ward not found in official directory.' });
        }

        for (let attempt = 0; attempt < 8; attempt++) {
          const repId = generateEntityId('REP');
          const referralCode = generateRepresentativeReferralCode(ward.wardNumber);
          try {
            const inserted = await db.transaction(async (tx) => {
              await tx.insert(bvaReferralCodes).values({
                code: referralCode,
                codeFormat: 'BVA-XXXXX',
                ownerType: 'WARD_REPRESENTATIVE',
                ownerRefId: repId,
                ownerDisplayName: fullName,
                jurisdictionId: ward.jurisdiction,
                assignedWardId: ward.wardId,
                assignedWardNumber: ward.wardNumber,
                status: 'active',
                validFrom: termStart,
                expiresAt: termEnd,
                createdByStaffEmail: req.staff!.email
              });

              return tx
                .insert(bvaRepresentatives)
                .values({
                  repId,
                  fullName,
                  roleType,
                  officeTitle,
                  jurisdiction: ward.jurisdiction,
                  assignedWardId: ward.wardId,
                  assignedWardNumber: ward.wardNumber,
                  termStart,
                  termEnd,
                  referralCode,
                  referralCodeStatus: 'active'
                })
                .returning();
            });

            await writeAuditLog({
              staffEmail: req.staff!.email,
              staffRole: req.staff!.role,
              actionType: 'REPRESENTATIVE_CREATED',
              targetRef: repId,
              outcome: 'allowed',
              metadata: {
                roleType,
                assignedWardNumber: ward.wardNumber,
                referralCode,
                codeFormat: 'BVA-XXXXX'
              },
              clientIp: getClientIp(req)
            });

            return res.status(201).json({ representative: inserted[0] });
          } catch (err) {
            const code = (err as { cause?: { code?: string }; code?: string })?.cause?.code || (err as { code?: string })?.code;
            if (code === '23505') continue;
            throw err;
          }
        }
        return res.status(500).json({ code: 'CODE_COLLISION', message: 'Could not generate unique code. Retry.' });
      } catch (err) {
        console.error('create rep error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to create representative.' });
      }
    }
  );

  router.patch(
    '/representatives/:repId/status',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('reps:manage'),
    async (req: OpsRequest, res) => {
      const repId = String(req.params.repId || '').trim();
      const status = typeof req.body?.referralCodeStatus === 'string' ? req.body.referralCodeStatus : '';
      const termEnd = typeof req.body?.termEnd === 'string' ? sanitizeCardText(req.body.termEnd).slice(0, 24) : undefined;
      const reason = sanitizeCardText(String(req.body?.reason || 'Representative status update'));

      if (!['active', 'suspended', 'expired'].includes(status)) {
        return res.status(400).json({
          code: 'INVALID_STATUS',
          message: 'Status must be active, suspended, or expired.'
        });
      }

      try {
        const updated = await db.transaction(async (tx) => {
          const rows = await tx
            .update(bvaRepresentatives)
            .set({
              referralCodeStatus: status,
              ...(termEnd !== undefined ? { termEnd: termEnd || null } : {}),
              updatedAt: new Date()
            })
            .where(eq(bvaRepresentatives.repId, repId))
            .returning();

          if (rows[0]) {
            await tx
              .update(bvaReferralCodes)
              .set({
                status,
                ...(termEnd !== undefined ? { expiresAt: termEnd || null } : {}),
                updatedAt: new Date()
              })
              .where(eq(bvaReferralCodes.code, rows[0].referralCode));
          }
          return rows;
        });

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Representative record not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'REPRESENTATIVE_STATUS_UPDATED',
          targetRef: repId,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: { referralCodeStatus: status, referralCode: updated[0].referralCode, termEnd: termEnd ?? null },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ representative: updated[0] });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update representative status.' });
      }
    }
  );

  // 16. UNIFIED REFERRAL CODE REGISTRY & NAMED-PERSON REFERRAL MANAGEMENT (BVA-XXX / BVA-XXXX / BVA-XXXXX)
  router.get('/referral-codes', requireVerifiedStaff, requirePermission('referrals:read'), async (req, res) => {
    try {
      await ensureVerifiedWardsSeeded();
      const view = typeof req.query.view === 'string' ? req.query.view.trim().toLowerCase() : 'all';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const page = Math.max(1, Number(req.query.page || 1) || 1);
      const limit = Math.min(50, Math.max(5, Number(req.query.limit || 25) || 25));
      const offset = (page - 1) * limit;

      const conditions = [];
      if (view === 'member') {
        conditions.push(eq(bvaReferralCodes.ownerType, 'MEMBER'));
      } else if (view === 'representative') {
        conditions.push(eq(bvaReferralCodes.ownerType, 'WARD_REPRESENTATIVE'));
      } else if (view === 'named') {
        conditions.push(eq(bvaReferralCodes.ownerType, 'NAMED_PERSON'));
      } else if (view === 'inactive') {
        conditions.push(ne(bvaReferralCodes.status, 'active'));
      }

      if (q) {
        const normalizedCodeSearch = normalizeReferralCode(q);
        // Fast-path exact PK lookup when query is a complete BVA referral code (avoids 500k-row LIKE scan)
        if (isValidReferralCodeFormat(normalizedCodeSearch)) {
          conditions.push(eq(bvaReferralCodes.code, normalizedCodeSearch));
        } else {
          const qLike = `%${q.toUpperCase()}%`;
          conditions.push(
            or(
              eq(bvaReferralCodes.code, normalizedCodeSearch),
              sql`UPPER(${bvaReferralCodes.code}) LIKE ${qLike}`,
              sql`UPPER(${bvaReferralCodes.ownerDisplayName}) LIKE ${qLike}`
            )
          );
        }
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [
        totalFilteredRes,
        rows,
        summaryByCategory,
        threeCharCountRes
      ] = await Promise.all([
        db.select({ total: count() }).from(bvaReferralCodes).where(whereClause),
        db
          .select()
          .from(bvaReferralCodes)
          .where(whereClause)
          .orderBy(desc(bvaReferralCodes.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({
            ownerType: bvaReferralCodes.ownerType,
            status: bvaReferralCodes.status,
            total: count()
          })
          .from(bvaReferralCodes)
          .groupBy(bvaReferralCodes.ownerType, bvaReferralCodes.status),
        db
          .select({ total: count() })
          .from(bvaReferralCodes)
          .where(eq(bvaReferralCodes.codeFormat, 'BVA-XXX'))
      ]);

      const codesInPage = rows.map((r) => r.code);
      const namedOwnerIdsInPage = Array.from(
        new Set(rows.filter((r) => r.ownerType === 'NAMED_PERSON').map((r) => r.ownerRefId))
      );

      const [attributionRows, namedOwnersInPage] = await Promise.all([
        codesInPage.length > 0
          ? db
              .select({
                referralCodeUsed: bvaReferralRecords.referralCodeUsed,
                total: count()
              })
              .from(bvaReferralRecords)
              .where(
                and(
                  inArray(bvaReferralRecords.referralCodeUsed, codesInPage),
                  eq(bvaReferralRecords.attributionStatus, 'active')
                )
              )
              .groupBy(bvaReferralRecords.referralCodeUsed)
          : Promise.resolve([]),
        namedOwnerIdsInPage.length > 0
          ? db
              .select()
              .from(bvaNamedReferralOwners)
              .where(inArray(bvaNamedReferralOwners.namedOwnerId, namedOwnerIdsInPage))
          : Promise.resolve([])
      ]);

      const attrCountMap = new Map<string, number>();
      for (const a of attributionRows) {
        attrCountMap.set(a.referralCodeUsed, Number(a.total));
      }

      const namedOwnerMap = new Map<string, (typeof namedOwnersInPage)[number]>();
      for (const n of namedOwnersInPage) {
        namedOwnerMap.set(n.namedOwnerId, n);
      }

      const summary = {
        all: 0,
        member: 0,
        representative: 0,
        named: 0,
        inactive: 0
      };
      for (const s of summaryByCategory) {
        const n = Number(s.total);
        summary.all += n;
        if (s.ownerType === 'MEMBER') summary.member += n;
        else if (s.ownerType === 'WARD_REPRESENTATIVE') summary.representative += n;
        else if (s.ownerType === 'NAMED_PERSON') summary.named += n;
        if (s.status !== 'active') summary.inactive += n;
      }

      const origin = resolvePublicOrigin(req);
      const threeCharCapacity = evaluateThreeCharCapacity(Number(threeCharCountRes[0]?.total ?? 0));

      return res.status(200).json({
        page,
        limit,
        total: Number(totalFilteredRes[0]?.total ?? 0),
        summary,
        threeCharCapacity,
        codes: rows.map((r) => {
          const namedMeta = r.ownerType === 'NAMED_PERSON' ? namedOwnerMap.get(r.ownerRefId) : null;
          // Privacy safeguard: member rows mask full member name in bulk lists unless looked up via exact audited lookup
          const safeOwnerDisplay =
            r.ownerType === 'MEMBER'
              ? `Member Card · ${r.code}`
              : r.ownerDisplayName || r.ownerRefId;

          return {
            code: r.code,
            codeFormat: r.codeFormat,
            ownerType: r.ownerType,
            ownerRefId: r.ownerRefId,
            ownerDisplayName: safeOwnerDisplay,
            roleCategory: namedMeta?.roleCategory || null,
            jurisdictionId: r.jurisdictionId,
            assignedWardId: r.assignedWardId,
            assignedWardNumber: r.assignedWardNumber,
            status: r.status,
            validFrom: r.validFrom,
            expiresAt: r.expiresAt,
            replacedByCode: r.replacedByCode,
            createdByStaffEmail: r.createdByStaffEmail,
            createdAt: r.createdAt.toISOString(),
            attributedMembersCount: attrCountMap.get(r.code) ?? 0,
            referralLink: origin ? `${origin}/?ref=${encodeURIComponent(r.code)}#bva-membership` : `/?ref=${encodeURIComponent(r.code)}#bva-membership`
          };
        })
      });
    } catch (err) {
      console.error('ops referral-codes list error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load referral code registry.' });
    }
  });

  // Code Details Drawer payload
  router.get('/referral-codes/:code', requireVerifiedStaff, requirePermission('referrals:read'), async (req, res) => {
    const normalized = normalizeReferralCode(String(req.params.code || ''));
    if (!normalized) {
      return res.status(400).json({ code: 'INVALID_CODE', message: 'Provide a valid referral code.' });
    }
    try {
      const codeRows = await db
        .select()
        .from(bvaReferralCodes)
        .where(eq(bvaReferralCodes.code, normalized))
        .limit(1);
      const reg = codeRows[0];
      if (!reg) {
        return res.status(404).json({ code: 'NOT_FOUND', message: 'Referral code not found in registry.' });
      }

      const [attrRes, auditRows, repRows, namedRows] = await Promise.all([
        db
          .select({ total: count() })
          .from(bvaReferralRecords)
          .where(
            and(
              eq(bvaReferralRecords.referralCodeUsed, reg.code),
              eq(bvaReferralRecords.attributionStatus, 'active')
            )
          ),
        db
          .select()
          .from(bvaOpsAuditLogs)
          .where(
            or(
              eq(bvaOpsAuditLogs.targetRef, reg.code),
              eq(bvaOpsAuditLogs.targetRef, reg.ownerRefId)
            )
          )
          .orderBy(desc(bvaOpsAuditLogs.createdAt))
          .limit(15),
        reg.ownerType === 'WARD_REPRESENTATIVE'
          ? db.select().from(bvaRepresentatives).where(eq(bvaRepresentatives.repId, reg.ownerRefId)).limit(1)
          : Promise.resolve([]),
        reg.ownerType === 'NAMED_PERSON'
          ? db
              .select()
              .from(bvaNamedReferralOwners)
              .where(eq(bvaNamedReferralOwners.namedOwnerId, reg.ownerRefId))
              .limit(1)
          : Promise.resolve([])
      ]);

      const origin = resolvePublicOrigin(req);
      return res.status(200).json({
        detail: {
          code: reg.code,
          codeFormat: reg.codeFormat,
          ownerType: reg.ownerType,
          ownerRefId: reg.ownerRefId,
          ownerDisplayName: reg.ownerType === 'MEMBER' ? `BVA Member (${reg.code})` : reg.ownerDisplayName,
          jurisdictionId: reg.jurisdictionId,
          assignedWardId: reg.assignedWardId,
          assignedWardNumber: reg.assignedWardNumber,
          status: reg.status,
          validFrom: reg.validFrom,
          expiresAt: reg.expiresAt,
          replacedByCode: reg.replacedByCode,
          createdByStaffEmail: reg.createdByStaffEmail,
          createdAt: reg.createdAt.toISOString(),
          updatedAt: reg.updatedAt.toISOString(),
          attributedMembersCount: Number(attrRes[0]?.total ?? 0),
          referralLink: origin
            ? `${origin}/?ref=${encodeURIComponent(reg.code)}#bva-membership`
            : `/?ref=${encodeURIComponent(reg.code)}#bva-membership`,
          representativeMeta: repRows[0] || null,
          namedOwnerMeta: namedRows[0] || null
        },
        auditEvents: auditRows
      });
    } catch (err) {
      console.error('ops referral-code detail error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load code details.' });
    }
  });

  // Create Admin-Authorized Named Individual Referral Code (BVA-XXX or BVA-XXXX)
  router.post(
    '/named-referrals',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('referrals:manage'),
    async (req: OpsRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const fullName = sanitizeCardText(String(body.fullName || '')).slice(0, 80);
      const roleCategory = sanitizeCardText(String(body.roleCategory || '')).slice(0, 64);
      const codeFormat = body.codeFormat === 'BVA-XXX' ? 'BVA-XXX' : 'BVA-XXXX';
      const jurisdictionId = sanitizeCardText(String(body.jurisdictionId || 'VVCMC')).slice(0, 24) || null;
      const assignedWardId = sanitizeCardText(String(body.assignedWardId || '')) || null;
      const validFrom = sanitizeCardText(String(body.validFrom || new Date().toISOString().slice(0, 10))).slice(0, 24);
      const expiresAt = body.expiresAt ? sanitizeCardText(String(body.expiresAt)).slice(0, 24) : null;
      const status = body.status === 'suspended' ? 'suspended' : 'active';
      const internalNotes = sanitizeCardText(String(body.internalNotes || '')).slice(0, 400);
      const authorizationConfirmed = body.authorizationConfirmed === true;

      if (fullName.length < 2) {
        return res.status(400).json({ code: 'INVALID_NAME', message: 'Enter the full name of the authorized individual.' });
      }
      if (roleCategory.length < 2) {
        return res.status(400).json({ code: 'INVALID_ROLE', message: 'Specify the role or category (e.g. Volunteer, Coordinator).' });
      }
      if (!authorizationConfirmed) {
        return res.status(400).json({
          code: 'AUTHORIZATION_REQUIRED',
          message: 'Confirm official authorization before creating a named referral code.'
        });
      }

      try {
        await ensureVerifiedWardsSeeded();

        // Capacity safeguard for BVA-XXX (32,768 max)
        if (codeFormat === 'BVA-XXX') {
          const used3Res = await db
            .select({ total: count() })
            .from(bvaReferralCodes)
            .where(eq(bvaReferralCodes.codeFormat, 'BVA-XXX'));
          const cap = evaluateThreeCharCapacity(Number(used3Res[0]?.total ?? 0));
          if (cap.level === 'exhausted') {
            return res.status(409).json({
              code: 'BVA_XXX_CAPACITY_EXHAUSTED',
              message: 'All 32,768 BVA-XXX codes are allocated. Please select BVA-XXXX (1,048,576 capacity) instead.'
            });
          }
        }

        let resolvedWardNumber: number | null = null;
        let resolvedWardId: string | null = null;
        if (assignedWardId) {
          const wardRows = await db.select().from(bvaWards).where(eq(bvaWards.wardId, assignedWardId)).limit(1);
          if (!wardRows[0]) {
            return res.status(404).json({ code: 'WARD_NOT_FOUND', message: 'Selected ward was not found.' });
          }
          resolvedWardId = wardRows[0].wardId;
          resolvedWardNumber = wardRows[0].wardNumber;
        }

        const charLen: 3 | 4 = codeFormat === 'BVA-XXX' ? 3 : 4;
        for (let attempt = 0; attempt < 10; attempt++) {
          const namedOwnerId = generateEntityId('NRO');
          const code = generateNamedReferralCode(charLen);
          try {
            const created = await db.transaction(async (tx) => {
              await tx.insert(bvaReferralCodes).values({
                code,
                codeFormat,
                ownerType: 'NAMED_PERSON',
                ownerRefId: namedOwnerId,
                ownerDisplayName: fullName,
                jurisdictionId,
                assignedWardId: resolvedWardId,
                assignedWardNumber: resolvedWardNumber,
                status,
                validFrom,
                expiresAt,
                createdByStaffEmail: req.staff!.email
              });

              const ownerRows = await tx
                .insert(bvaNamedReferralOwners)
                .values({
                  namedOwnerId,
                  fullName,
                  roleCategory,
                  jurisdictionId,
                  assignedWardId: resolvedWardId,
                  assignedWardNumber: resolvedWardNumber,
                  activeReferralCode: code,
                  status,
                  validFrom,
                  expiresAt,
                  internalNotes,
                  authorizedByStaffEmail: req.staff!.email
                })
                .returning();

              return ownerRows[0];
            });

            await writeAuditLog({
              staffEmail: req.staff!.email,
              staffRole: req.staff!.role,
              actionType: 'NAMED_REFERRAL_CODE_CREATED',
              targetRef: code,
              outcome: 'allowed',
              reasonOrCase: `Authorized named referral owner: ${fullName} (${roleCategory})`,
              metadata: {
                namedOwnerId,
                code,
                codeFormat,
                roleCategory,
                assignedWardNumber: resolvedWardNumber,
                status
              },
              clientIp: getClientIp(req)
            });

            const origin = resolvePublicOrigin(req);
            return res.status(201).json({
              owner: created,
              code,
              referralLink: origin
                ? `${origin}/?ref=${encodeURIComponent(code)}#bva-membership`
                : `/?ref=${encodeURIComponent(code)}#bva-membership`
            });
          } catch (err) {
            const pgCode = (err as { cause?: { code?: string }; code?: string })?.cause?.code || (err as { code?: string })?.code;
            if (pgCode === '23505') continue;
            throw err;
          }
        }

        return res.status(500).json({
          code: 'CODE_COLLISION',
          message: 'Unable to generate a unique code after retries. Try BVA-XXXX format.'
        });
      } catch (err) {
        console.error('create named-referral error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to create named referral code.' });
      }
    }
  );

  // Update Referral Code Status (Activate / Suspend / Expire — NEVER deletes historical attributions)
  router.patch(
    '/referral-codes/:code/status',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('referrals:manage'),
    async (req: OpsRequest, res) => {
      const normalized = normalizeReferralCode(String(req.params.code || ''));
      const status = typeof req.body?.status === 'string' ? req.body.status : '';
      const expiresAt = typeof req.body?.expiresAt === 'string' ? sanitizeCardText(req.body.expiresAt).slice(0, 24) : undefined;
      const reason = sanitizeCardText(String(req.body?.reason || '')).slice(0, 300);

      if (!normalized) {
        return res.status(400).json({ code: 'INVALID_CODE', message: 'Invalid referral code.' });
      }
      if (!['active', 'suspended', 'expired'].includes(status)) {
        return res.status(400).json({ code: 'INVALID_STATUS', message: 'Status must be active, suspended, or expired.' });
      }
      if (reason.length < 6) {
        return res.status(400).json({ code: 'REASON_REQUIRED', message: 'Provide a clear audit reason (min 6 chars).' });
      }

      try {
        const existingRows = await db
          .select()
          .from(bvaReferralCodes)
          .where(eq(bvaReferralCodes.code, normalized))
          .limit(1);
        const existing = existingRows[0];
        if (!existing) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Referral code not found.' });
        }
        if (existing.status === 'replaced') {
          return res.status(409).json({
            code: 'CODE_REPLACED',
            message: `This code was already replaced by ${existing.replacedByCode || 'a newer code'} and cannot be reactivated.`
          });
        }

        await db.transaction(async (tx) => {
          await tx
            .update(bvaReferralCodes)
            .set({
              status,
              ...(expiresAt !== undefined ? { expiresAt: expiresAt || null } : {}),
              updatedAt: new Date()
            })
            .where(eq(bvaReferralCodes.code, normalized));

          if (existing.ownerType === 'NAMED_PERSON') {
            await tx
              .update(bvaNamedReferralOwners)
              .set({
                status,
                ...(expiresAt !== undefined ? { expiresAt: expiresAt || null } : {}),
                updatedAt: new Date()
              })
              .where(eq(bvaNamedReferralOwners.namedOwnerId, existing.ownerRefId));
          } else if (existing.ownerType === 'WARD_REPRESENTATIVE') {
            await tx
              .update(bvaRepresentatives)
              .set({
                referralCodeStatus: status,
                ...(expiresAt !== undefined ? { termEnd: expiresAt || null } : {}),
                updatedAt: new Date()
              })
              .where(eq(bvaRepresentatives.repId, existing.ownerRefId));
          }
        });

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'REFERRAL_CODE_STATUS_UPDATED',
          targetRef: normalized,
          outcome: 'allowed',
          reasonOrCase: reason,
          metadata: {
            previousStatus: existing.status,
            nextStatus: status,
            ownerType: existing.ownerType,
            ownerRefId: existing.ownerRefId
          },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true, code: normalized, status });
      } catch (err) {
        console.error('update referral-code status error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update referral code status.' });
      }
    }
  );

  // Replace Code for Named-Person or Ward Representative (preserves old code & all historical attributions!)
  router.post(
    '/referral-codes/:code/replace',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('referrals:manage'),
    async (req: OpsRequest, res) => {
      const normalized = normalizeReferralCode(String(req.params.code || ''));
      const reason = sanitizeCardText(String(req.body?.reason || '')).slice(0, 300);
      const requestedFormat = req.body?.codeFormat === 'BVA-XXX' ? 'BVA-XXX' : 'BVA-XXXX';

      if (!normalized || reason.length < 6) {
        return res.status(400).json({
          code: 'INVALID_INPUT',
          message: 'Provide a valid code and audit reason (min 6 chars) to issue a replacement code.'
        });
      }

      try {
        const existingRows = await db
          .select()
          .from(bvaReferralCodes)
          .where(eq(bvaReferralCodes.code, normalized))
          .limit(1);
        const existing = existingRows[0];
        if (!existing) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Referral code not found.' });
        }
        if (existing.ownerType === 'MEMBER') {
          return res.status(400).json({
            code: 'MEMBER_CODE_IMMUTABLE',
            message: 'A member’s permanent BVA-XXXXX membership/referral identifier cannot be replaced or overwritten.'
          });
        }
        if (existing.status === 'replaced') {
          return res.status(409).json({
            code: 'ALREADY_REPLACED',
            message: `This code was already replaced by ${existing.replacedByCode || 'another code'}.`
          });
        }

        const nextFormat =
          existing.ownerType === 'WARD_REPRESENTATIVE' ? 'BVA-XXXXX' : requestedFormat;

        for (let attempt = 0; attempt < 10; attempt++) {
          const newCode =
            existing.ownerType === 'WARD_REPRESENTATIVE'
              ? generateRepresentativeReferralCode()
              : generateNamedReferralCode(nextFormat === 'BVA-XXX' ? 3 : 4);
          try {
            await db.transaction(async (tx) => {
              await tx.insert(bvaReferralCodes).values({
                code: newCode,
                codeFormat: nextFormat,
                ownerType: existing.ownerType,
                ownerRefId: existing.ownerRefId,
                ownerDisplayName: existing.ownerDisplayName,
                jurisdictionId: existing.jurisdictionId,
                assignedWardId: existing.assignedWardId,
                assignedWardNumber: existing.assignedWardNumber,
                status: 'active',
                validFrom: new Date().toISOString().slice(0, 10),
                expiresAt: existing.expiresAt,
                createdByStaffEmail: req.staff!.email
              });

              await tx
                .update(bvaReferralCodes)
                .set({
                  status: 'replaced',
                  replacedByCode: newCode,
                  updatedAt: new Date()
                })
                .where(eq(bvaReferralCodes.code, normalized));

              if (existing.ownerType === 'NAMED_PERSON') {
                await tx
                  .update(bvaNamedReferralOwners)
                  .set({ activeReferralCode: newCode, status: 'active', updatedAt: new Date() })
                  .where(eq(bvaNamedReferralOwners.namedOwnerId, existing.ownerRefId));
              } else if (existing.ownerType === 'WARD_REPRESENTATIVE') {
                await tx
                  .update(bvaRepresentatives)
                  .set({ referralCode: newCode, referralCodeStatus: 'active', updatedAt: new Date() })
                  .where(eq(bvaRepresentatives.repId, existing.ownerRefId));
              }
            });

            await writeAuditLog({
              staffEmail: req.staff!.email,
              staffRole: req.staff!.role,
              actionType: 'REFERRAL_CODE_REPLACED',
              targetRef: normalized,
              outcome: 'allowed',
              reasonOrCase: reason,
              metadata: {
                oldCode: normalized,
                newCode,
                ownerType: existing.ownerType,
                ownerRefId: existing.ownerRefId
              },
              clientIp: getClientIp(req)
            });

            return res.status(200).json({ ok: true, oldCode: normalized, newCode });
          } catch (err) {
            const pgCode = (err as { cause?: { code?: string }; code?: string })?.cause?.code || (err as { code?: string })?.code;
            if (pgCode === '23505') continue;
            throw err;
          }
        }

        return res.status(500).json({ code: 'CODE_COLLISION', message: 'Unable to generate replacement code. Retry.' });
      } catch (err) {
        console.error('replace referral-code error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to replace referral code.' });
      }
    }
  );

  // 16B. MEMBER REFERRALS & 4-SOURCE RECONCILIATION
  router.get('/referrals', requireVerifiedStaff, requirePermission('referrals:read'), async (_req, res) => {
    try {
      const [sourceCounts, recentReferrals, topMemberReferrers, topNamedReferrers] = await Promise.all([
        db
          .select({
            source: bvaMemberships.primaryEnrollmentSource,
            total: count()
          })
          .from(bvaMemberships)
          .groupBy(bvaMemberships.primaryEnrollmentSource),
        db
          .select({
            id: bvaReferralRecords.id,
            newMembershipCode: bvaReferralRecords.newMembershipCode,
            referralType: bvaReferralRecords.referralType,
            referralCodeUsed: bvaReferralRecords.referralCodeUsed,
            referringMemberCode: bvaReferralRecords.referringMemberCode,
            referringRepId: bvaReferralRecords.referringRepId,
            referringRepWardNumber: bvaReferralRecords.referringRepWardNumber,
            referringNamedOwnerId: bvaReferralRecords.referringNamedOwnerId,
            attributionStatus: bvaReferralRecords.attributionStatus,
            correctionNote: bvaReferralRecords.correctionNote,
            createdAt: bvaReferralRecords.createdAt,
            memberResidentialWard: bvaMemberships.residentialWardNumber
          })
          .from(bvaReferralRecords)
          .leftJoin(bvaMemberships, eq(bvaReferralRecords.newMembershipCode, bvaMemberships.membershipCode))
          .orderBy(desc(bvaReferralRecords.createdAt))
          .limit(50),
        db
          .select({
            referringMemberCode: bvaReferralRecords.referringMemberCode,
            referredCount: count()
          })
          .from(bvaReferralRecords)
          .where(
            and(
              eq(bvaReferralRecords.referralType, 'MEMBER_REFERRAL'),
              eq(bvaReferralRecords.attributionStatus, 'active')
            )
          )
          .groupBy(bvaReferralRecords.referringMemberCode)
          .orderBy(desc(count()))
          .limit(15),
        db
          .select({
            namedOwnerId: bvaNamedReferralOwners.namedOwnerId,
            fullName: bvaNamedReferralOwners.fullName,
            roleCategory: bvaNamedReferralOwners.roleCategory,
            activeReferralCode: bvaNamedReferralOwners.activeReferralCode,
            referredCount: count()
          })
          .from(bvaReferralRecords)
          .innerJoin(
            bvaNamedReferralOwners,
            eq(bvaReferralRecords.referringNamedOwnerId, bvaNamedReferralOwners.namedOwnerId)
          )
          .where(
            and(
              eq(bvaReferralRecords.referralType, 'NAMED_PERSON_REFERRAL'),
              eq(bvaReferralRecords.attributionStatus, 'active')
            )
          )
          .groupBy(
            bvaNamedReferralOwners.namedOwnerId,
            bvaNamedReferralOwners.fullName,
            bvaNamedReferralOwners.roleCategory,
            bvaNamedReferralOwners.activeReferralCode
          )
          .orderBy(desc(count()))
          .limit(15)
      ]);

      let directCount = 0;
      let repCount = 0;
      let memberReferralCount = 0;
      let namedPersonReferralCount = 0;
      for (const row of sourceCounts) {
        const n = Number(row.total);
        if (row.source === 'WARD_REPRESENTATIVE') repCount += n;
        else if (row.source === 'MEMBER_REFERRAL') memberReferralCount += n;
        else if (row.source === 'NAMED_PERSON_REFERRAL') namedPersonReferralCount += n;
        else directCount += n;
      }
      const totalIssued = directCount + repCount + memberReferralCount + namedPersonReferralCount;

      return res.status(200).json({
        counts: {
          totalIssued,
          directCount,
          repCount,
          memberReferralCount,
          namedPersonReferralCount
        },
        reconciliation: reconcileEnrollmentTotals({
          totalIssued,
          directCount,
          repCount,
          memberReferralCount,
          namedPersonReferralCount
        }),
        recentReferrals,
        topMemberReferrers: topMemberReferrers.filter((r) => Boolean(r.referringMemberCode)),
        topNamedReferrers
      });
    } catch (err) {
      console.error('ops referrals error:', err);
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load referral reconciliation.' });
    }
  });

  // Audited correction / voiding of an invalid referral attribution (keeps 4-source totals reconciled!)
  router.patch(
    '/referrals/:id/correct',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('referrals:manage'),
    async (req: OpsRequest, res) => {
      const id = Number(req.params.id);
      const attributionStatus =
        req.body?.attributionStatus === 'voided' ? 'voided' : req.body?.attributionStatus === 'corrected' ? 'corrected' : '';
      const correctionNote = sanitizeCardText(String(req.body?.correctionNote || '')).slice(0, 300);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ code: 'INVALID_ID', message: 'Invalid referral record ID.' });
      }
      if (!attributionStatus || correctionNote.length < 8) {
        return res.status(400).json({
          code: 'INVALID_INPUT',
          message: 'Select voided or corrected status and provide a clear audit note (min 8 chars).'
        });
      }

      try {
        const existingRows = await db
          .select()
          .from(bvaReferralRecords)
          .where(eq(bvaReferralRecords.id, id))
          .limit(1);
        const existing = existingRows[0];
        if (!existing) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Referral attribution record not found.' });
        }

        await db.transaction(async (tx) => {
          await tx
            .update(bvaReferralRecords)
            .set({ attributionStatus, correctionNote })
            .where(eq(bvaReferralRecords.id, id));

          if (attributionStatus === 'voided') {
            await tx
              .update(bvaMemberships)
              .set({
                primaryEnrollmentSource: 'DIRECT',
                referrerMemberCode: null,
                referrerRepresentativeId: null,
                referrerRepresentativeWard: null,
                referrerNamedOwnerId: null,
                referralCodeUsed: null,
                updatedAt: new Date()
              })
              .where(eq(bvaMemberships.membershipCode, existing.newMembershipCode));
          }
        });

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'REFERRAL_ATTRIBUTION_CORRECTED',
          targetRef: existing.newMembershipCode,
          outcome: 'allowed',
          reasonOrCase: correctionNote,
          metadata: {
            referralRecordId: id,
            previousReferralCode: existing.referralCodeUsed,
            attributionStatus
          },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true, id, attributionStatus });
      } catch (err) {
        console.error('correct referral error:', err);
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update referral attribution.' });
      }
    }
  );

  // 17. DUPLICATE REGISTRATION REVIEW (Controlled Human Review — NEVER Auto-Merge)
  router.get('/duplicates', requireVerifiedStaff, requirePermission('duplicates:read'), async (req, res) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    try {
      const rows =
        statusFilter && (DUPLICATE_DECISIONS as readonly string[]).includes(statusFilter)
          ? await db
              .select()
              .from(bvaDuplicateCases)
              .where(eq(bvaDuplicateCases.status, statusFilter))
              .orderBy(desc(bvaDuplicateCases.createdAt))
              .limit(50)
          : await db
              .select()
              .from(bvaDuplicateCases)
              .orderBy(desc(bvaDuplicateCases.createdAt))
              .limit(50);

      return res.status(200).json({ cases: rows });
    } catch {
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load duplicate review queue.' });
    }
  });

  router.patch(
    '/duplicates/:caseNumber',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('duplicates:resolve'),
    async (req: OpsRequest, res) => {
      const caseNumber = String(req.params.caseNumber || '').trim();
      const status = typeof req.body?.status === 'string' ? req.body.status : '';
      const decisionNote = sanitizeCardText(String(req.body?.decisionNote || ''));

      if (!['distinct_confirmed', 'clarification_requested', 'duplicate_resolved'].includes(status)) {
        return res.status(400).json({ code: 'INVALID_DECISION', message: 'Select a valid operator review decision.' });
      }
      if (decisionNote.length < 6) {
        return res.status(400).json({ code: 'NOTE_REQUIRED', message: 'Provide a clear review note (min 6 chars).' });
      }

      try {
        const updated = await db
          .update(bvaDuplicateCases)
          .set({
            status,
            decisionNote,
            resolvedByStaffEmail: req.staff!.email,
            resolvedAt: new Date()
          })
          .where(eq(bvaDuplicateCases.caseNumber, caseNumber))
          .returning();

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Duplicate review case not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'DUPLICATE_CASE_DECIDED',
          targetRef: caseNumber,
          outcome: 'allowed',
          reasonOrCase: decisionNote,
          metadata: { decision: status },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ case: updated[0] });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to save review decision.' });
      }
    }
  );

  // 18. MEMBER SUPPORT CENTRE (10 Official Categories & 5 States)
  router.get('/support-cases', requireVerifiedStaff, requirePermission('support:read'), async (req, res) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    try {
      const cases =
        statusFilter && (SUPPORT_CASE_STATUSES as readonly string[]).includes(statusFilter)
          ? await db
              .select()
              .from(bvaSupportCases)
              .where(eq(bvaSupportCases.status, statusFilter))
              .orderBy(desc(bvaSupportCases.updatedAt))
              .limit(60)
          : await db.select().from(bvaSupportCases).orderBy(desc(bvaSupportCases.updatedAt)).limit(60);

      return res.status(200).json({
        categories: SUPPORT_CASE_CATEGORIES,
        statuses: SUPPORT_CASE_STATUSES,
        cases
      });
    } catch {
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load support cases.' });
    }
  });

  router.post(
    '/support-cases',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('support:manage'),
    async (req: OpsRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const category = typeof body.category === 'string' ? body.category : '';
      const rawCode = typeof body.membershipCodeRef === 'string' ? body.membershipCodeRef.trim() : '';
      const summary = sanitizeCardText(String(body.summary || '')).slice(0, 400);
      const assignedStaffEmail =
        typeof body.assignedStaffEmail === 'string' && body.assignedStaffEmail.trim()
          ? body.assignedStaffEmail.trim().toLowerCase()
          : req.staff!.email;

      if (!(SUPPORT_CASE_CATEGORIES as readonly string[]).includes(category)) {
        return res.status(400).json({ code: 'INVALID_CATEGORY', message: 'Select a valid support category.' });
      }
      if (summary.length < 8) {
        return res.status(400).json({ code: 'INVALID_SUMMARY', message: 'Provide a brief support summary (min 8 chars).' });
      }

      let normalizedCode: string | null = null;
      if (rawCode) {
        const candidate = normalizeMembershipCode(rawCode);
        if (!isValidMembershipCode(candidate)) {
          return res.status(400).json({ code: 'INVALID_CODE', message: 'Membership reference must be a valid BVA code.' });
        }
        normalizedCode = candidate;
      }

      try {
        const caseNumber = generateEntityId('SUP');
        const created = await db
          .insert(bvaSupportCases)
          .values({
            caseNumber,
            category,
            status: 'open',
            membershipCodeRef: normalizedCode,
            assignedStaffEmail,
            summary,
            createdByStaffEmail: req.staff!.email
          })
          .returning();

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'SUPPORT_CASE_CREATED',
          targetRef: caseNumber,
          outcome: 'allowed',
          metadata: { category, membershipCodeRef: normalizedCode },
          clientIp: getClientIp(req)
        });

        return res.status(201).json({ case: created[0] });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to create support case.' });
      }
    }
  );

  router.patch(
    '/support-cases/:caseNumber',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('support:manage'),
    async (req: OpsRequest, res) => {
      const caseNumber = String(req.params.caseNumber || '').trim();
      const status = typeof req.body?.status === 'string' ? req.body.status : '';
      const resolutionNotes =
        typeof req.body?.resolutionNotes === 'string'
          ? sanitizeCardText(req.body.resolutionNotes).slice(0, 600)
          : undefined;

      if (!(SUPPORT_CASE_STATUSES as readonly string[]).includes(status)) {
        return res.status(400).json({ code: 'INVALID_STATUS', message: 'Select a valid support case status.' });
      }

      try {
        const updated = await db
          .update(bvaSupportCases)
          .set({
            status,
            ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
            updatedAt: new Date()
          })
          .where(eq(bvaSupportCases.caseNumber, caseNumber))
          .returning();

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Support case not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'SUPPORT_CASE_UPDATED',
          targetRef: caseNumber,
          outcome: 'allowed',
          reasonOrCase: resolutionNotes || `Status changed to ${status}`,
          metadata: { status },
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ case: updated[0] });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update support case.' });
      }
    }
  );

  // 19. STAFF ACCOUNTS & ACTIVE SESSION MANAGEMENT
  router.get('/staff', requireVerifiedStaff, requirePermission('staff:read'), async (_req, res) => {
    try {
      const [accounts, activeSessions] = await Promise.all([
        db
          .select({
            id: bvaStaffAccounts.id,
            email: bvaStaffAccounts.email,
            fullName: bvaStaffAccounts.fullName,
            role: bvaStaffAccounts.role,
            mfaEnabled: bvaStaffAccounts.mfaEnabled,
            status: bvaStaffAccounts.status,
            failedLoginCount: bvaStaffAccounts.failedLoginCount,
            lastLoginAt: bvaStaffAccounts.lastLoginAt,
            createdAt: bvaStaffAccounts.createdAt
          })
          .from(bvaStaffAccounts)
          .orderBy(bvaStaffAccounts.createdAt),
        db
          .select({
            sessionId: bvaStaffSessions.sessionId,
            staffAccountId: bvaStaffSessions.staffAccountId,
            mfaVerified: bvaStaffSessions.mfaVerified,
            expiresAt: bvaStaffSessions.expiresAt,
            createdAt: bvaStaffSessions.createdAt,
            staffEmail: bvaStaffAccounts.email,
            staffRole: bvaStaffAccounts.role
          })
          .from(bvaStaffSessions)
          .innerJoin(bvaStaffAccounts, eq(bvaStaffSessions.staffAccountId, bvaStaffAccounts.id))
          .where(and(isNull(bvaStaffSessions.revokedAt), gte(bvaStaffSessions.expiresAt, new Date())))
          .orderBy(desc(bvaStaffSessions.createdAt))
          .limit(50)
      ]);

      return res.status(200).json({
        roles: ALL_STAFF_ROLES.map((r) => ({ role: r, ...STAFF_ROLE_LABELS[r] })),
        accounts,
        activeSessions
      });
    } catch {
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load staff accounts.' });
    }
  });

  router.post(
    '/staff',
    express.json({ limit: '16kb' }),
    requireVerifiedStaff,
    requirePermission('staff:manage'),
    async (req: OpsRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const fullName = sanitizeCardText(String(body.fullName || '')).slice(0, 80);
      const role = body.role;
      const password = typeof body.password === 'string' ? body.password : '';

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ code: 'INVALID_EMAIL', message: 'Enter a valid official email address.' });
      }
      if (fullName.length < 2) {
        return res.status(400).json({ code: 'INVALID_NAME', message: 'Enter the staff member full name.' });
      }
      if (!isValidStaffRole(role)) {
        return res.status(400).json({ code: 'INVALID_ROLE', message: 'Select a valid staff role.' });
      }
      const pwCheck = validateStaffPasswordStrength(password);
      if (!pwCheck.valid) {
        return res.status(400).json({ code: 'WEAK_PASSWORD', message: pwCheck.reason });
      }

      try {
        const mfaSecret = generateBase32Secret();
        const inserted = await db
          .insert(bvaStaffAccounts)
          .values({
            email,
            fullName,
            role,
            passwordHash: hashStaffPassword(password),
            mfaSecretEnc: encryptMfaSecret(mfaSecret),
            mfaEnabled: false,
            status: 'active'
          })
          .returning({
            id: bvaStaffAccounts.id,
            email: bvaStaffAccounts.email,
            fullName: bvaStaffAccounts.fullName,
            role: bvaStaffAccounts.role,
            mfaEnabled: bvaStaffAccounts.mfaEnabled,
            status: bvaStaffAccounts.status
          });

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'STAFF_ACCOUNT_CREATED',
          targetRef: email,
          outcome: 'allowed',
          metadata: { assignedRole: role },
          clientIp: getClientIp(req)
        });

        return res.status(201).json({ account: inserted[0] });
      } catch (err) {
        const code = (err as { cause?: { code?: string }; code?: string })?.cause?.code || (err as { code?: string })?.code;
        if (code === '23505') {
          return res.status(409).json({ code: 'EMAIL_EXISTS', message: 'A staff account with this email already exists.' });
        }
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to provision staff account.' });
      }
    }
  );

  router.patch(
    '/staff/:id',
    express.json({ limit: '8kb' }),
    requireVerifiedStaff,
    requirePermission('staff:manage'),
    async (req: OpsRequest, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ code: 'INVALID_ID', message: 'Invalid staff account ID.' });
      }
      if (id === req.staff!.staffId && req.body?.status === 'suspended') {
        return res.status(400).json({ code: 'CANNOT_SUSPEND_SELF', message: 'You cannot suspend your own active session.' });
      }

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (req.body?.status === 'active' || req.body?.status === 'suspended') {
        updates.status = req.body.status;
      }
      if (isValidStaffRole(req.body?.role)) {
        updates.role = req.body.role;
      }

      try {
        const updated = await db
          .update(bvaStaffAccounts)
          .set(updates)
          .where(eq(bvaStaffAccounts.id, id))
          .returning({
            id: bvaStaffAccounts.id,
            email: bvaStaffAccounts.email,
            role: bvaStaffAccounts.role,
            status: bvaStaffAccounts.status
          });

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Staff account not found.' });
        }

        if (updates.status === 'suspended') {
          await db
            .update(bvaStaffSessions)
            .set({ revokedAt: new Date() })
            .where(and(eq(bvaStaffSessions.staffAccountId, id), isNull(bvaStaffSessions.revokedAt)));
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'STAFF_ACCOUNT_UPDATED',
          targetRef: updated[0].email,
          outcome: 'allowed',
          metadata: updates,
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ account: updated[0] });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to update staff account.' });
      }
    }
  );

  router.post(
    '/staff/sessions/:sessionId/revoke',
    requireVerifiedStaff,
    requirePermission('staff:manage'),
    async (req: OpsRequest, res) => {
      const sessionId = String(req.params.sessionId || '').trim();
      try {
        const updated = await db
          .update(bvaStaffSessions)
          .set({ revokedAt: new Date() })
          .where(eq(bvaStaffSessions.sessionId, sessionId))
          .returning({ sessionId: bvaStaffSessions.sessionId });

        if (!updated[0]) {
          return res.status(404).json({ code: 'NOT_FOUND', message: 'Session not found.' });
        }

        await writeAuditLog({
          staffEmail: req.staff!.email,
          staffRole: req.staff!.role,
          actionType: 'STAFF_SESSION_REVOKED',
          targetRef: sessionId,
          outcome: 'allowed',
          clientIp: getClientIp(req)
        });

        return res.status(200).json({ ok: true });
      } catch {
        return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to revoke session.' });
      }
    }
  );

  // 20. APPEND-ONLY AUDIT LOGS VIEWER (Read-only, never editable or deletable)
  router.get('/audit-logs', requireVerifiedStaff, requirePermission('audit:read'), async (req, res) => {
    const actionFilter = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const actorFilter = typeof req.query.actor === 'string' ? req.query.actor.trim().toLowerCase() : '';
    const limit = Math.min(100, Math.max(10, Number(req.query.limit || 50)));

    try {
      const conditions = [];
      if (actionFilter) conditions.push(eq(bvaOpsAuditLogs.actionType, actionFilter));
      if (actorFilter) conditions.push(eq(bvaOpsAuditLogs.staffEmail, actorFilter));

      const logs = await db
        .select()
        .from(bvaOpsAuditLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(bvaOpsAuditLogs.createdAt))
        .limit(limit);

      return res.status(200).json({ logs });
    } catch {
      return res.status(503).json({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to load audit logs.' });
    }
  });

  // 21. LIVE SYSTEM HEALTH (Real PostgreSQL & Configuration Diagnostics — Zero Fake Green Checks)
  router.get('/health', requireVerifiedStaff, requirePermission('health:read'), async (req, res) => {
    const checkedAt = new Date().toISOString();
    try {
      const start = Date.now();
      const pingRes = await db.execute(
        sql`SELECT pg_database_size(current_database()) AS db_bytes, current_database() AS db_name`
      );
      const dbLatencyMs = Date.now() - start;
      const firstRow = (pingRes.rows?.[0] || {}) as { db_bytes?: string | number; db_name?: string };

      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [memberCount, photoCount, auditCount, errors24h] = await Promise.all([
        db.select({ total: count() }).from(bvaMemberships),
        db.select({ total: count() }).from(bvaMemberPhotos),
        db.select({ total: count() }).from(bvaOpsAuditLogs),
        db
          .select({
            endpoint: bvaOpsTelemetryEvents.endpoint,
            statusCode: bvaOpsTelemetryEvents.statusCode,
            errorCode: bvaOpsTelemetryEvents.errorCode,
            total: count()
          })
          .from(bvaOpsTelemetryEvents)
          .where(gte(bvaOpsTelemetryEvents.createdAt, since24h))
          .groupBy(
            bvaOpsTelemetryEvents.endpoint,
            bvaOpsTelemetryEvents.statusCode,
            bvaOpsTelemetryEvents.errorCode
          )
      ]);

      const publicOrigin = resolvePublicOrigin(req);
      const customMasterKey = Boolean((process.env.OPS_MASTER_SECRET || '').trim().length >= 16);
      const customTokenSecret = Boolean((process.env.MEMBERSHIP_TOKEN_SECRET || '').trim().length >= 16);

      const poolStats = getPostgresPoolStats();
      const runtimeStats = getMembershipRuntimeStats();

      return res.status(200).json({
        checkedAt,
        database: {
          connected: true,
          latencyMs: dbLatencyMs,
          databaseName: firstRow.db_name || 'postgres',
          sizeBytes: Number(firstRow.db_bytes || 0),
          membershipRows: Number(memberCount[0]?.total ?? 0),
          photoRows: Number(photoCount[0]?.total ?? 0),
          auditRows: Number(auditCount[0]?.total ?? 0),
          pool: poolStats
        },
        runtime: runtimeStats,
        checks: [
          {
            id: 'postgres_connectivity',
            label: 'Cloud SQL PostgreSQL Connectivity',
            status: dbLatencyMs < 1500 ? 'healthy' : 'degraded',
            detail: `Live SELECT responded in ${dbLatencyMs} ms (pool ${poolStats.totalCount}/${poolStats.configuredMax}, waiting: ${poolStats.waitingCount}).`
          },
          {
            id: 'public_qr_origin',
            label: 'Public QR Origin Configuration',
            status: publicOrigin ? 'healthy' : 'warning',
            detail: publicOrigin
              ? `Configured origin: ${publicOrigin}`
              : 'PUBLIC_SITE_ORIGIN / APP_URL is not set to a non-localhost origin.'
          },
          {
            id: 'mfa_enforcement',
            label: 'Mandatory Staff TOTP MFA & Session Store',
            status: 'healthy',
            detail: 'RFC-6238 TOTP required on all staff sessions; server-backed revocable tokens active.'
          },
          {
            id: 'dedicated_secrets',
            label: 'Dedicated Production Encryption Keys',
            status: customMasterKey && customTokenSecret ? 'healthy' : 'warning',
            detail:
              customMasterKey && customTokenSecret
                ? 'OPS_MASTER_SECRET and MEMBERSHIP_TOKEN_SECRET are explicitly configured.'
                : 'Using derived fallback key material; set dedicated OPS_MASTER_SECRET and MEMBERSHIP_TOKEN_SECRET before large-scale production launch.'
          },
          {
            id: 'photo_object_storage',
            label: 'Member Portrait Storage Tier (500k+ Scale)',
            status: 'warning',
            detail:
              'Portraits are currently stored as Base64 inside bva_member_photos. Offload binary portraits to a private Google Cloud Storage bucket before exceeding 50,000+ active records.'
          },
          {
            id: 'backup_and_recovery',
            label: 'Automated Cloud SQL Backups & Point-in-Time Recovery',
            status: 'info',
            detail: 'Managed externally in Google Cloud SQL console; verify PITR retention and run restore drills directly in GCP.'
          }
        ],
        errors24h
      });
    } catch (err) {
      return res.status(503).json({
        checkedAt,
        database: { connected: false, error: err instanceof Error ? err.message : 'Connection failed' }
      });
    }
  });

  // Mount BVA Membership Management System 7.0 sub-routers
  const v7Deps = {
    requireVerifiedStaff,
    requirePermission,
    writeAuditLog,
    getClientIp,
    resolvePublicOrigin
  };
  router.use('/v7', createOpsMembersV7Router(v7Deps));
  router.use('/v7', createOpsWardsV7Router(v7Deps));
  router.use('/v7', createOpsAnalyticsV7Router(v7Deps));
  router.use('/v7', createOpsEventsV7Router(v7Deps));

  return router;
}
