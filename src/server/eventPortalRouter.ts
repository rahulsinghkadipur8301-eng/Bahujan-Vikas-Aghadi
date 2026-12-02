import crypto from 'node:crypto';
import express from 'express';
import { and, count, desc, eq, gt, isNull, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bvaEventAttendance,
  bvaEventCheckinRequests,
  bvaEventOrganizerAccounts,
  bvaEventOrganizerSessions,
  bvaEventScanEvents,
  bvaEvents,
  bvaExportAuditLogs,
  bvaMemberships,
  bvaQrVerifications
} from '../db/schema.ts';
import { generateEntityId } from './opsCrypto.ts';
import { extractMembershipCodeFromQrInput } from './opsEventsV7Router.ts';
import { formatIstTimestamp } from './opsV7Shared.ts';
import {
  EVENT_SESSION_TTL_MS,
  EventPortalRateLimiter,
  buildSessionCookieHeader,
  extractBearerOrCookieToken,
  generateSessionToken,
  hashClientIp,
  hashEventPassword,
  hashSessionToken,
  isValidEventUsername,
  normalizeEventUsername,
  readEnvEventOrganizer,
  timingSafeEqualString,
  validateEventPasswordStrength,
  verifyEventCsrfRequest,
  verifyEventPassword
} from './eventPortalAuth.ts';
import {
  EventAttendanceRawRow,
  EventScanRawRow,
  buildEventReportArtifact,
  computeEventAggregateStats
} from './eventPortalReports.ts';

interface EventOrganizerSessionContext {
  sessionId: string;
  accountId: number | null;
  username: string;
  displayName: string;
  envManaged: boolean;
}

interface EventPortalRequest extends express.Request {
  organizer?: EventOrganizerSessionContext;
}

const VALID_PORTAL_EVENT_STATUSES = new Set(['open', 'scheduled', 'closed', 'draft', 'cancelled']);

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function parseEventDateTimeIst(dateStr: string, timeStr: string): Date | null {
  const d = dateStr.trim();
  const t = timeStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(t)) return null;
  const fullTime = t.length === 5 ? `${t}:00` : t;
  const parsed = new Date(`${d}T${fullTime}.000+05:30`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function formatIstDateAndTime(dt: Date): { date: string; time: string } {
  const ist = new Date(dt.getTime() + 5.5 * 60 * 60 * 1000);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mi = String(ist.getUTCMinutes()).padStart(2, '0');
  return {
    date: `${yyyy}-${mm}-${dd}`,
    time: `${hh}:${mi}`
  };
}

export function createEventPortalRouter(): express.Router {
  const router = express.Router();
  const loginRateLimiter = new EventPortalRateLimiter({ maxAttempts: 6, windowMs: 15 * 60 * 1000 });
  const setupRateLimiter = new EventPortalRateLimiter({ maxAttempts: 5, windowMs: 15 * 60 * 1000 });

  // Prevent browser/CDN caching on all authenticated event portal API responses
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // CSRF check for all mutating endpoints (allows Authorization: Bearer, X-Requested-With, or matching Origin)
  const requireCsrfSafe: express.RequestHandler = (req, res, next) => {
    if (!verifyEventCsrfRequest(req)) {
      return res.status(403).json({
        code: 'CSRF_VALIDATION_FAILED',
        message: 'Invalid request origin or missing event portal security header.'
      });
    }
    return next();
  };

  async function resolveActiveSession(req: express.Request): Promise<EventOrganizerSessionContext | null> {
    const { token } = extractBearerOrCookieToken(req);
    if (!token) return null;
    const tokenHash = hashSessionToken(token);
    const now = new Date();

    const rows = await db
      .select()
      .from(bvaEventOrganizerSessions)
      .where(
        and(
          eq(bvaEventOrganizerSessions.tokenHash, tokenHash),
          isNull(bvaEventOrganizerSessions.revokedAt),
          gt(bvaEventOrganizerSessions.expiresAt, now)
        )
      )
      .limit(1);

    const session = rows[0];
    if (!session) return null;

    const envOrg = readEnvEventOrganizer();
    if (envOrg) {
      if (session.username !== envOrg.username) return null;
      return {
        sessionId: session.sessionId,
        accountId: session.accountId,
        username: session.username,
        displayName: session.displayName,
        envManaged: true
      };
    }

    if (session.accountId !== null) {
      const accRows = await db
        .select()
        .from(bvaEventOrganizerAccounts)
        .where(eq(bvaEventOrganizerAccounts.id, session.accountId))
        .limit(1);
      const acc = accRows[0];
      if (!acc || acc.status !== 'active' || acc.credentialVersion !== session.credentialVersion) {
        return null;
      }
      return {
        sessionId: session.sessionId,
        accountId: acc.id,
        username: acc.username,
        displayName: acc.displayName,
        envManaged: false
      };
    }

    return null;
  }

  const requireEventOrganizer: express.RequestHandler = async (req: EventPortalRequest, res, next) => {
    try {
      const session = await resolveActiveSession(req);
      if (!session) {
        return res.status(401).json({
          code: 'EVENT_SESSION_REQUIRED',
          message: 'Your event portal session has expired or is invalid. Please log in again.'
        });
      }
      req.organizer = session;
      return next();
    } catch (err) {
      console.error('Event portal auth middleware error:', err);
      return res.status(503).json({
        code: 'EVENT_AUTH_UNAVAILABLE',
        message: 'Unable to verify your event portal session right now.'
      });
    }
  };

  // ============================================================================
  // 1. AUTH STATUS (Checks whether logged in, env-managed, or needs one-time claim)
  // ============================================================================
  router.get('/auth/status', async (req, res) => {
    try {
      const envOrg = readEnvEventOrganizer();
      const session = await resolveActiveSession(req);

      if (session) {
        return res.status(200).json({
          authenticated: true,
          needsSetup: false,
          envManaged: Boolean(envOrg),
          organizer: {
            username: session.username,
            displayName: session.displayName,
            role: 'event_organizer'
          }
        });
      }

      if (envOrg) {
        return res.status(200).json({
          authenticated: false,
          needsSetup: false,
          envManaged: true
        });
      }

      const [existingAcc] = await db
        .select({ total: count() })
        .from(bvaEventOrganizerAccounts)
        .where(eq(bvaEventOrganizerAccounts.status, 'active'));

      return res.status(200).json({
        authenticated: false,
        needsSetup: Number(existingAcc?.total ?? 0) === 0,
        envManaged: false
      });
    } catch (err) {
      console.error('GET /api/event-portal/auth/status failed:', err);
      return res.status(503).json({
        code: 'EVENT_AUTH_STATUS_ERROR',
        message: 'Unable to check Event Portal login status right now.'
      });
    }
  });

  // ============================================================================
  // 2. ONE-TIME FIRST-RUN ORGANIZER SETUP (Only when env vars unset & no account exists)
  // ============================================================================
  router.post('/auth/setup', express.json({ limit: '16kb' }), requireCsrfSafe, async (req, res) => {
    const clientIp = getClientIp(req);
    const rateKey = `setup:${hashClientIp(clientIp)}`;
    const rateCheck = setupRateLimiter.check(rateKey);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return res.status(429).json({
        code: 'RATE_LIMITED',
        message: `Too many setup attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`
      });
    }

    if (readEnvEventOrganizer()) {
      return res.status(409).json({
        code: 'ENV_CREDENTIALS_CONFIGURED',
        message: 'Event organizer credentials are already configured by the server environment.'
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const username = normalizeEventUsername(body.username);
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 80)
        : 'BVA Event Organizer';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEventUsername(username)) {
      setupRateLimiter.recordFailure(rateKey);
      return res.status(400).json({
        code: 'INVALID_USERNAME',
        message: 'Username must be 3 to 48 characters using letters, numbers, dots, hyphens, or underscores.'
      });
    }

    const pwCheck = validateEventPasswordStrength(password);
    if (!pwCheck.valid) {
      setupRateLimiter.recordFailure(rateKey);
      return res.status(400).json({
        code: 'WEAK_PASSWORD',
        message: pwCheck.reason || 'Choose a stronger password.'
      });
    }

    try {
      const [existing] = await db.select({ total: count() }).from(bvaEventOrganizerAccounts);
      if (Number(existing?.total ?? 0) > 0) {
        return res.status(409).json({
          code: 'ORGANIZER_ALREADY_CLAIMED',
          message: 'An authorized Event Organizer account already exists. Please log in instead.'
        });
      }

      const { hash, salt } = hashEventPassword(password);
      const inserted = await db
        .insert(bvaEventOrganizerAccounts)
        .values({
          username,
          displayName,
          passwordHash: hash,
          passwordSalt: salt,
          credentialVersion: 1,
          status: 'active',
          lastLoginAt: new Date()
        })
        .onConflictDoNothing()
        .returning();

      const account = inserted[0];
      if (!account) {
        return res.status(409).json({
          code: 'ORGANIZER_ALREADY_CLAIMED',
          message: 'An authorized Event Organizer account already exists. Please log in instead.'
        });
      }

      const { sessionId, rawToken, tokenHash } = generateSessionToken();
      const expiresAt = new Date(Date.now() + EVENT_SESSION_TTL_MS);

      await db.insert(bvaEventOrganizerSessions).values({
        sessionId,
        accountId: account.id,
        username: account.username,
        displayName: account.displayName,
        tokenHash,
        credentialVersion: account.credentialVersion,
        ipHash: hashClientIp(clientIp),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        expiresAt
      });

      setupRateLimiter.reset(rateKey);
      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(rawToken, req, EVENT_SESSION_TTL_MS / 1000)
      );

      return res.status(201).json({
        authenticated: true,
        token: rawToken,
        expiresAt: expiresAt.toISOString(),
        organizer: {
          username: account.username,
          displayName: account.displayName,
          role: 'event_organizer'
        }
      });
    } catch (err) {
      console.error('POST /api/event-portal/auth/setup failed:', err);
      return res.status(503).json({
        code: 'EVENT_SETUP_FAILED',
        message: 'Unable to initialize Event Organizer account right now.'
      });
    }
  });

  // ============================================================================
  // 3. ORGANIZER LOGIN (Rate-limited, scrypt-verified, dedicated server session)
  // ============================================================================
  router.post('/auth/login', express.json({ limit: '16kb' }), requireCsrfSafe, async (req, res) => {
    const clientIp = getClientIp(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const username = normalizeEventUsername(body.username);
    const password = typeof body.password === 'string' ? body.password : '';

    const ipKey = `login-ip:${hashClientIp(clientIp)}`;
    const userKey = `login-user:${username || 'empty'}`;

    const ipLimit = loginRateLimiter.check(ipKey);
    const userLimit = loginRateLimiter.check(userKey);
    if (!ipLimit.allowed || !userLimit.allowed) {
      const retryAfter = Math.max(ipLimit.retryAfterSeconds, userLimit.retryAfterSeconds);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        code: 'LOGIN_RATE_LIMITED',
        message: `Too many failed login attempts. Please wait ${retryAfter} seconds and try again.`
      });
    }

    if (!username || !password) {
      loginRateLimiter.recordFailure(ipKey);
      return res.status(400).json({
        code: 'CREDENTIALS_REQUIRED',
        message: 'Enter both your organizer username and password.'
      });
    }

    try {
      const envOrg = readEnvEventOrganizer();
      let matchedAccountId: number | null = null;
      let matchedUsername = '';
      let matchedDisplayName = 'BVA Event Organizer';
      let credentialVersion = 1;

      if (envOrg) {
        const userOk = timingSafeEqualString(username, envOrg.username);
        const passOk = timingSafeEqualString(password, envOrg.password);
        if (!userOk || !passOk) {
          loginRateLimiter.recordFailure(ipKey);
          loginRateLimiter.recordFailure(userKey);
          return res.status(401).json({
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password. Please check your organizer credentials and try again.'
          });
        }
        matchedUsername = envOrg.username;
        matchedDisplayName = envOrg.displayName;
      } else {
        const accRows = await db
          .select()
          .from(bvaEventOrganizerAccounts)
          .where(eq(bvaEventOrganizerAccounts.username, username))
          .limit(1);
        const acc = accRows[0];
        if (
          !acc ||
          acc.status !== 'active' ||
          !verifyEventPassword(password, acc.passwordHash, acc.passwordSalt)
        ) {
          loginRateLimiter.recordFailure(ipKey);
          loginRateLimiter.recordFailure(userKey);
          return res.status(401).json({
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password. Please check your organizer credentials and try again.'
          });
        }
        matchedAccountId = acc.id;
        matchedUsername = acc.username;
        matchedDisplayName = acc.displayName;
        credentialVersion = acc.credentialVersion;

        await db
          .update(bvaEventOrganizerAccounts)
          .set({ lastLoginAt: new Date(), updatedAt: new Date() })
          .where(eq(bvaEventOrganizerAccounts.id, acc.id));
      }

      const { sessionId, rawToken, tokenHash } = generateSessionToken();
      const expiresAt = new Date(Date.now() + EVENT_SESSION_TTL_MS);

      await db.insert(bvaEventOrganizerSessions).values({
        sessionId,
        accountId: matchedAccountId,
        username: matchedUsername,
        displayName: matchedDisplayName,
        tokenHash,
        credentialVersion,
        ipHash: hashClientIp(clientIp),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        expiresAt
      });

      loginRateLimiter.reset(ipKey);
      loginRateLimiter.reset(userKey);

      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(rawToken, req, EVENT_SESSION_TTL_MS / 1000)
      );

      return res.status(200).json({
        authenticated: true,
        token: rawToken,
        expiresAt: expiresAt.toISOString(),
        envManaged: Boolean(envOrg),
        organizer: {
          username: matchedUsername,
          displayName: matchedDisplayName,
          role: 'event_organizer'
        }
      });
    } catch (err) {
      console.error('POST /api/event-portal/auth/login failed:', err);
      return res.status(503).json({
        code: 'EVENT_LOGIN_UNAVAILABLE',
        message: 'Unable to sign in right now. Please check your connection and try again.'
      });
    }
  });

  // ============================================================================
  // 4. LOGOUT (Revokes server-side session & clears cookie)
  // ============================================================================
  router.post('/auth/logout', requireCsrfSafe, async (req, res) => {
    try {
      const { token } = extractBearerOrCookieToken(req);
      if (token) {
        await db
          .update(bvaEventOrganizerSessions)
          .set({ revokedAt: new Date() })
          .where(eq(bvaEventOrganizerSessions.tokenHash, hashSessionToken(token)));
      }
      res.setHeader('Set-Cookie', buildSessionCookieHeader('', req, 0));
      return res.status(200).json({ loggedOut: true });
    } catch (err) {
      console.error('POST /api/event-portal/auth/logout failed:', err);
      res.setHeader('Set-Cookie', buildSessionCookieHeader('', req, 0));
      return res.status(200).json({ loggedOut: true });
    }
  });

  // ============================================================================
  // 5. CREDENTIAL ROTATION (Rotates organizer password & revokes other sessions)
  // ============================================================================
  router.post(
    '/auth/rotate-credentials',
    express.json({ limit: '16kb' }),
    requireCsrfSafe,
    requireEventOrganizer,
    async (req: EventPortalRequest, res) => {
      const org = req.organizer!;
      if (org.envManaged || org.accountId === null) {
        return res.status(400).json({
          code: 'ENV_MANAGED_CREDENTIALS',
          message:
            'Credentials are managed via server environment variables (EVENT_ORGANIZER_USERNAME / EVENT_ORGANIZER_PASSWORD). Rotate them in your deployment environment settings.'
        });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
      const newUsernameRaw =
        typeof body.newUsername === 'string' && body.newUsername.trim()
          ? normalizeEventUsername(body.newUsername)
          : org.username;

      if (!isValidEventUsername(newUsernameRaw)) {
        return res.status(400).json({
          code: 'INVALID_USERNAME',
          message: 'Username must be 3 to 48 characters using letters, numbers, dots, hyphens, or underscores.'
        });
      }
      const pwCheck = validateEventPasswordStrength(newPassword);
      if (!pwCheck.valid) {
        return res.status(400).json({
          code: 'WEAK_PASSWORD',
          message: pwCheck.reason || 'Choose a stronger new password.'
        });
      }

      try {
        const rows = await db
          .select()
          .from(bvaEventOrganizerAccounts)
          .where(eq(bvaEventOrganizerAccounts.id, org.accountId))
          .limit(1);
        const acc = rows[0];
        if (!acc || !verifyEventPassword(currentPassword, acc.passwordHash, acc.passwordSalt)) {
          return res.status(401).json({
            code: 'INVALID_CURRENT_PASSWORD',
            message: 'Current password is incorrect.'
          });
        }

        const { hash, salt } = hashEventPassword(newPassword);
        const nextVersion = acc.credentialVersion + 1;
        const now = new Date();

        await db
          .update(bvaEventOrganizerAccounts)
          .set({
            username: newUsernameRaw,
            passwordHash: hash,
            passwordSalt: salt,
            credentialVersion: nextVersion,
            rotatedAt: now,
            updatedAt: now
          })
          .where(eq(bvaEventOrganizerAccounts.id, acc.id));

        // Revoke all previous sessions and issue a fresh rotated session
        await db
          .update(bvaEventOrganizerSessions)
          .set({ revokedAt: now })
          .where(
            and(
              eq(bvaEventOrganizerSessions.accountId, acc.id),
              isNull(bvaEventOrganizerSessions.revokedAt)
            )
          );

        const { sessionId, rawToken, tokenHash } = generateSessionToken();
        const expiresAt = new Date(Date.now() + EVENT_SESSION_TTL_MS);

        await db.insert(bvaEventOrganizerSessions).values({
          sessionId,
          accountId: acc.id,
          username: newUsernameRaw,
          displayName: acc.displayName,
          tokenHash,
          credentialVersion: nextVersion,
          ipHash: hashClientIp(getClientIp(req)),
          userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
          expiresAt
        });

        res.setHeader(
          'Set-Cookie',
          buildSessionCookieHeader(rawToken, req, EVENT_SESSION_TTL_MS / 1000)
        );

        return res.status(200).json({
          rotated: true,
          token: rawToken,
          expiresAt: expiresAt.toISOString(),
          organizer: {
            username: newUsernameRaw,
            displayName: acc.displayName,
            role: 'event_organizer'
          }
        });
      } catch (err) {
        console.error('POST /api/event-portal/auth/rotate-credentials failed:', err);
        return res.status(503).json({
          code: 'ROTATION_FAILED',
          message: 'Unable to update organizer credentials right now.'
        });
      }
    }
  );

  // ============================================================================
  // 6. LIST EVENTS FOR MOBILE DASHBOARD (Active Event + History + Totals)
  // ============================================================================
  router.get('/events', requireEventOrganizer, async (_req: EventPortalRequest, res) => {
    try {
      const [events, attStats, scanStats] = await Promise.all([
        db.select().from(bvaEvents).orderBy(desc(bvaEvents.createdAt), desc(bvaEvents.startAt)),
        db
          .select({
            eventId: bvaEventAttendance.eventId,
            uniqueCheckedIn: sql<number>`COUNT(DISTINCT ${bvaEventAttendance.membershipCode}) FILTER (WHERE ${bvaEventAttendance.attendanceStatus} != 'voided')::int`,
            latestCheckedInAt: sql<string | null>`MAX(${bvaEventAttendance.checkedInAt})::text`
          })
          .from(bvaEventAttendance)
          .groupBy(bvaEventAttendance.eventId),
        db
          .select({
            eventId: bvaEventScanEvents.eventId,
            duplicateAttempts: sql<number>`COUNT(*) FILTER (WHERE ${bvaEventScanEvents.scanOutcome} = 'duplicate')::int`,
            failedAttempts: sql<number>`COUNT(*) FILTER (WHERE ${bvaEventScanEvents.scanOutcome} NOT IN ('checked_in', 'duplicate'))::int`,
            totalScans: sql<number>`COUNT(*)::int`
          })
          .from(bvaEventScanEvents)
          .groupBy(bvaEventScanEvents.eventId)
      ]);

      const attMap = new Map(attStats.map((a) => [a.eventId, a]));
      const scanMap = new Map(scanStats.map((s) => [s.eventId, s]));

      const mapped = events.map((ev) => {
        const att = attMap.get(ev.eventId);
        const sc = scanMap.get(ev.eventId);
        const startIst = formatIstDateAndTime(ev.startAt);
        const endIst = formatIstDateAndTime(ev.endAt);
        return {
          eventId: ev.eventId,
          title: ev.title,
          purpose: ev.description,
          venue: ev.venue,
          eventDate: startIst.date,
          startTime: startIst.time,
          endTime: endIst.time,
          startAt: ev.startAt.toISOString(),
          endAt: ev.endAt.toISOString(),
          startAtIst: formatIstTimestamp(ev.startAt),
          endAtIst: formatIstTimestamp(ev.endAt),
          status: ev.status,
          organizerName: ev.organizerName,
          uniqueCheckedIn: Number(att?.uniqueCheckedIn ?? 0),
          duplicateAttempts: Number(sc?.duplicateAttempts ?? 0),
          failedScans: Number(sc?.failedAttempts ?? 0),
          totalScans: Number(sc?.totalScans ?? 0),
          latestCheckedInAtIst: att?.latestCheckedInAt
            ? formatIstTimestamp(new Date(att.latestCheckedInAt))
            : null
        };
      });

      const activeEvent = mapped.find((e) => e.status === 'open') || mapped[0] || null;
      const totalAttendanceAllEvents = mapped.reduce((sum, e) => sum + e.uniqueCheckedIn, 0);

      return res.status(200).json({
        activeEvent,
        totalAttendanceAllEvents,
        events: mapped,
        refreshedAt: new Date().toISOString(),
        refreshedAtIst: formatIstTimestamp(new Date())
      });
    } catch (err) {
      console.error('GET /api/event-portal/events failed:', err);
      return res.status(503).json({
        code: 'EVENTS_LOAD_FAILED',
        message: 'Unable to load events right now. Please try again.'
      });
    }
  });

  // ============================================================================
  // 7. CREATE EVENT (Defaults to 'open' so organizer can start scanning immediately)
  // ============================================================================
  router.post(
    '/events',
    express.json({ limit: '32kb' }),
    requireCsrfSafe,
    requireEventOrganizer,
    async (req: EventPortalRequest, res) => {
      const org = req.organizer!;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
      const purpose = typeof body.purpose === 'string' ? body.purpose.trim().slice(0, 500) : '';
      const venue = typeof body.venue === 'string' ? body.venue.trim().slice(0, 180) : '';
      const eventDate = typeof body.eventDate === 'string' ? body.eventDate.trim() : '';
      const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '';
      const endTime = typeof body.endTime === 'string' ? body.endTime.trim() : '';

      if (!title || title.length < 3) {
        return res.status(400).json({
          code: 'INVALID_EVENT_NAME',
          message: 'Enter an event name (at least 3 characters).'
        });
      }
      if (!purpose || purpose.length < 3) {
        return res.status(400).json({
          code: 'INVALID_EVENT_PURPOSE',
          message: 'Enter the event purpose (at least 3 characters).'
        });
      }
      if (!venue || venue.length < 2) {
        return res.status(400).json({
          code: 'INVALID_VENUE',
          message: 'Enter the event venue.'
        });
      }

      const startAt = parseEventDateTimeIst(eventDate, startTime);
      const endAt = parseEventDateTimeIst(eventDate, endTime);
      if (!startAt || !endAt) {
        return res.status(400).json({
          code: 'INVALID_SCHEDULE',
          message: 'Select a valid event date, start time, and end time.'
        });
      }
      if (endAt <= startAt) {
        return res.status(400).json({
          code: 'INVALID_TIME_RANGE',
          message: 'End time must be after start time.'
        });
      }

      try {
        const eventId = generateEntityId('EVT');
        await db.insert(bvaEvents).values({
          eventId,
          title,
          description: purpose,
          venue,
          startAt,
          endAt,
          status: 'open',
          organizerName: org.displayName,
          createdByStaffEmail: `event-organizer:${org.username}`
        });

        return res.status(201).json({
          eventId,
          title,
          purpose,
          venue,
          eventDate,
          startTime,
          endTime,
          status: 'open',
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          startAtIst: formatIstTimestamp(startAt),
          endAtIst: formatIstTimestamp(endAt)
        });
      } catch (err) {
        console.error('POST /api/event-portal/events failed:', err);
        return res.status(503).json({
          code: 'EVENT_CREATE_FAILED',
          message: 'Unable to create the event right now. Please retry.'
        });
      }
    }
  );

  // ============================================================================
  // 8. UPDATE EVENT DETAILS OR STATUS (Open / Closed)
  // ============================================================================
  router.patch(
    '/events/:eventId',
    express.json({ limit: '32kb' }),
    requireCsrfSafe,
    requireEventOrganizer,
    async (req: EventPortalRequest, res) => {
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};

      try {
        const rows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const existing = rows[0];
        if (!existing) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const updates: Partial<typeof bvaEvents.$inferInsert> = {
          updatedAt: new Date()
        };

        if (typeof body.title === 'string') {
          const trimmed = body.title.trim().slice(0, 140);
          if (trimmed.length < 3) {
            return res.status(400).json({ code: 'INVALID_EVENT_NAME', message: 'Event name must be at least 3 characters.' });
          }
          updates.title = trimmed;
        }
        if (typeof body.purpose === 'string') {
          const trimmed = body.purpose.trim().slice(0, 500);
          if (trimmed.length < 3) {
            return res.status(400).json({ code: 'INVALID_EVENT_PURPOSE', message: 'Event purpose must be at least 3 characters.' });
          }
          updates.description = trimmed;
        }
        if (typeof body.venue === 'string') {
          const trimmed = body.venue.trim().slice(0, 180);
          if (trimmed.length < 2) {
            return res.status(400).json({ code: 'INVALID_VENUE', message: 'Event venue is required.' });
          }
          updates.venue = trimmed;
        }
        if (typeof body.status === 'string') {
          if (!VALID_PORTAL_EVENT_STATUSES.has(body.status)) {
            return res.status(400).json({ code: 'INVALID_STATUS', message: 'Invalid event status.' });
          }
          updates.status = body.status;
        }

        if (typeof body.eventDate === 'string' && typeof body.startTime === 'string' && typeof body.endTime === 'string') {
          const startAt = parseEventDateTimeIst(body.eventDate, body.startTime);
          const endAt = parseEventDateTimeIst(body.eventDate, body.endTime);
          if (!startAt || !endAt || endAt <= startAt) {
            return res.status(400).json({
              code: 'INVALID_SCHEDULE',
              message: 'Select a valid event date and ensure end time is after start time.'
            });
          }
          updates.startAt = startAt;
          updates.endAt = endAt;
        }

        await db.update(bvaEvents).set(updates).where(eq(bvaEvents.eventId, eventId));

        return res.status(200).json({
          updated: true,
          eventId,
          status: updates.status || existing.status
        });
      } catch (err) {
        console.error('PATCH /api/event-portal/events/:eventId failed:', err);
        return res.status(503).json({
          code: 'EVENT_UPDATE_FAILED',
          message: 'Unable to update event details right now.'
        });
      }
    }
  );

  // ============================================================================
  // 9. LIVE ATTENDANCE DASHBOARD FOR AN EVENT
  // ============================================================================
  router.get('/events/:eventId/live', requireEventOrganizer, async (req: EventPortalRequest, res) => {
    const eventId = (req.params.eventId || '').trim();
    try {
      const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
      const ev = evRows[0];
      if (!ev) {
        return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
      }

      const [attendanceRows, scanRows] = await Promise.all([
        db
          .select({
            id: bvaEventAttendance.id,
            membershipCode: bvaEventAttendance.membershipCode,
            fullName: bvaMemberships.fullName,
            wardId: bvaMemberships.residentialWardId,
            locality: bvaMemberships.locality,
            sessionKey: bvaEventAttendance.sessionKey,
            checkinMethod: bvaEventAttendance.checkinMethod,
            attendanceStatus: bvaEventAttendance.attendanceStatus,
            staffEmail: bvaEventAttendance.staffEmail,
            checkedInAt: bvaEventAttendance.checkedInAt,
            gender: bvaMemberships.gender,
            motherTongue: bvaMemberships.motherTongue
          })
          .from(bvaEventAttendance)
          .leftJoin(bvaMemberships, eq(bvaEventAttendance.membershipCode, bvaMemberships.membershipCode))
          .where(eq(bvaEventAttendance.eventId, eventId))
          .orderBy(desc(bvaEventAttendance.checkedInAt)),
        db
          .select({
            id: bvaEventScanEvents.id,
            membershipCodeRef: bvaEventScanEvents.membershipCodeRef,
            scanOutcome: bvaEventScanEvents.scanOutcome,
            staffEmail: bvaEventScanEvents.staffEmail,
            scannedAt: bvaEventScanEvents.scannedAt
          })
          .from(bvaEventScanEvents)
          .where(eq(bvaEventScanEvents.eventId, eventId))
          .orderBy(desc(bvaEventScanEvents.scannedAt))
          .limit(500)
      ]);

      const stats = computeEventAggregateStats({
        attendanceRows: attendanceRows as EventAttendanceRawRow[],
        scanRows: scanRows as EventScanRawRow[]
      });

      const startIst = formatIstDateAndTime(ev.startAt);
      const endIst = formatIstDateAndTime(ev.endAt);
      const now = new Date();

      return res.status(200).json({
        event: {
          eventId: ev.eventId,
          title: ev.title,
          purpose: ev.description,
          venue: ev.venue,
          eventDate: startIst.date,
          startTime: startIst.time,
          endTime: endIst.time,
          startAt: ev.startAt.toISOString(),
          endAt: ev.endAt.toISOString(),
          startAtIst: formatIstTimestamp(ev.startAt),
          endAtIst: formatIstTimestamp(ev.endAt),
          status: ev.status,
          organizerName: ev.organizerName
        },
        stats: {
          uniqueCheckedIn: stats.uniqueCheckedIn,
          duplicateAttempts: stats.duplicateAttempts,
          failedScans: stats.failedScans,
          totalScans: stats.totalScans,
          firstCheckInIst: stats.firstCheckInIst,
          latestCheckInIst: stats.latestCheckInIst
        },
        checkInsOverTime: stats.checkInsOverTime,
        demographics: stats.demographics,
        // Minimal operational attendance register — NEVER exposes gender, mother tongue, mobile, DOB, or address!
        recentCheckIns: attendanceRows
          .filter((a) => a.attendanceStatus !== 'voided')
          .slice(0, 120)
          .map((a) => ({
            id: a.id,
            membershipCode: a.membershipCode,
            fullName: a.fullName || 'Verified BVA Member',
            wardId: a.wardId || '',
            locality: a.locality || '',
            checkinMethod: a.checkinMethod,
            checkedInAt: a.checkedInAt.toISOString(),
            checkedInAtIst: formatIstTimestamp(a.checkedInAt)
          })),
        recentScans: scanRows.slice(0, 40).map((s) => ({
          id: s.id,
          membershipCodeRef: s.membershipCodeRef,
          scanOutcome: s.scanOutcome,
          scannedAt: s.scannedAt.toISOString(),
          scannedAtIst: formatIstTimestamp(s.scannedAt)
        })),
        refreshedAt: now.toISOString(),
        refreshedAtIst: formatIstTimestamp(now)
      });
    } catch (err) {
      console.error('GET /api/event-portal/events/:eventId/live failed:', err);
      return res.status(503).json({
        code: 'EVENT_LIVE_UNAVAILABLE',
        message: 'Unable to refresh live attendance right now.'
      });
    }
  });

  // ============================================================================
  // 10. RELIABLE IDEMPOTENT & CONCURRENCY-SAFE QR CHECK-IN
  // ============================================================================
  router.post(
    '/events/:eventId/check-in',
    express.json({ limit: '24kb' }),
    requireCsrfSafe,
    requireEventOrganizer,
    async (req: EventPortalRequest, res) => {
      const org = req.organizer!;
      const actorTag = `event-organizer:${org.username}`;
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const rawInput = typeof body.qrOrCode === 'string' ? body.qrOrCode.trim() : '';
      const checkinMethod = body.checkinMethod === 'manual_code' ? 'manual_code' : 'qr_scan';
      const clientRequestId =
        typeof body.clientRequestId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.clientRequestId.trim())
          ? body.clientRequestId.trim()
          : '';
      const serverRequestId = clientRequestId || crypto.randomUUID();

      try {
        // 1. Check idempotency cache first so network retries return the exact original result without double-counting!
        if (clientRequestId) {
          const cachedRows = await db
            .select()
            .from(bvaEventCheckinRequests)
            .where(
              and(
                eq(bvaEventCheckinRequests.requestId, clientRequestId),
                eq(bvaEventCheckinRequests.eventId, eventId)
              )
            )
            .limit(1);
          if (cachedRows[0]) {
            try {
              const parsed = JSON.parse(cachedRows[0].responseJson);
              return res.status(200).json({ ...parsed, idempotentReplay: true });
            } catch {
              // Fall through if corrupted JSON
            }
          }
        }

        const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const ev = evRows[0];
        if (!ev) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const getUniqueAttendanceCount = async (): Promise<number> => {
          const [cnt] = await db
            .select({
              total: sql<number>`COUNT(DISTINCT ${bvaEventAttendance.membershipCode})::int`
            })
            .from(bvaEventAttendance)
            .where(
              and(
                eq(bvaEventAttendance.eventId, eventId),
                ne(bvaEventAttendance.attendanceStatus, 'voided')
              )
            );
          return Number(cnt?.total ?? 0);
        };

        const persistIdempotentAndRespond = async (
          outcome: string,
          membershipCodeRef: string,
          payload: Record<string, unknown>
        ) => {
          if (clientRequestId) {
            await db
              .insert(bvaEventCheckinRequests)
              .values({
                requestId: clientRequestId,
                eventId,
                membershipCodeRef: membershipCodeRef.slice(0, 64),
                outcome,
                responseJson: JSON.stringify(payload)
              })
              .onConflictDoNothing();
          }
          return res.status(200).json(payload);
        };

        // 2. Extract and validate membership code format
        const membershipCode = extractMembershipCodeFromQrInput(rawInput);
        if (!membershipCode) {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: rawInput.slice(0, 60) || 'EMPTY',
            scanOutcome: 'invalid',
            staffEmail: actorTag
          });
          const totalAttendance = await getUniqueAttendanceCount();
          return persistIdempotentAndRespond('invalid', rawInput.slice(0, 60) || 'EMPTY', {
            outcome: 'invalid',
            statusLabel: 'Invalid Membership QR',
            message: 'This QR code is not a valid BVA Membership ID.',
            totalAttendance
          });
        }

        // 3. Ensure event is open
        if (ev.status !== 'open') {
          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'event_closed',
            staffEmail: actorTag
          });
          const totalAttendance = await getUniqueAttendanceCount();
          return persistIdempotentAndRespond('event_closed', membershipCode, {
            outcome: 'event_closed',
            membershipCode,
            statusLabel: 'Event Check-In Closed',
            message: `Event check-in is currently ${ev.status}. Open the event to resume scanning.`,
            totalAttendance
          });
        }

        // 4. Verify member strictly against PostgreSQL registry
        const memberRows = await db
          .select({
            membershipCode: bvaMemberships.membershipCode,
            fullName: bvaMemberships.fullName,
            locality: bvaMemberships.locality,
            residentialWardId: bvaMemberships.residentialWardId,
            recordStatus: bvaMemberships.recordStatus
          })
          .from(bvaMemberships)
          .where(eq(bvaMemberships.membershipCode, membershipCode))
          .limit(1);

        const member = memberRows[0];
        if (!member) {
          await Promise.all([
            db.insert(bvaQrVerifications).values({
              membershipCode,
              verificationResult: 'invalid',
              verificationSource: 'event_checkin',
              staffEmail: actorTag,
              eventId,
              requestId: serverRequestId
            }),
            db.insert(bvaEventScanEvents).values({
              eventId,
              membershipCodeRef: membershipCode,
              scanOutcome: 'invalid',
              staffEmail: actorTag
            })
          ]);
          const totalAttendance = await getUniqueAttendanceCount();
          return persistIdempotentAndRespond('invalid', membershipCode, {
            outcome: 'invalid',
            membershipCode,
            statusLabel: 'Invalid Membership QR',
            message: `Membership ID ${membershipCode} was not found in the BVA registry.`,
            totalAttendance
          });
        }

        if (member.recordStatus !== 'active') {
          const outcome = member.recordStatus === 'revoked' ? 'revoked' : 'inactive';
          await Promise.all([
            db.insert(bvaQrVerifications).values({
              membershipCode,
              verificationResult: outcome,
              verificationSource: 'event_checkin',
              staffEmail: actorTag,
              eventId,
              requestId: serverRequestId
            }),
            db.insert(bvaEventScanEvents).values({
              eventId,
              membershipCodeRef: membershipCode,
              scanOutcome: outcome,
              staffEmail: actorTag
            })
          ]);
          const totalAttendance = await getUniqueAttendanceCount();
          return persistIdempotentAndRespond(outcome, membershipCode, {
            outcome,
            membershipCode,
            statusLabel: 'Invalid Membership QR',
            member: {
              membershipCode: member.membershipCode,
              fullName: member.fullName,
              wardId: member.residentialWardId,
              locality: member.locality
            },
            message:
              outcome === 'revoked'
                ? 'This membership card has been revoked and cannot be checked in.'
                : 'This membership card is inactive and cannot be checked in.',
            totalAttendance
          });
        }

        // 5. Record valid verification + ATOMIC unique check-in insert (concurrency-safe across multiple phones!)
        await db.insert(bvaQrVerifications).values({
          membershipCode,
          verificationResult: 'valid',
          verificationSource: 'event_checkin',
          staffEmail: actorTag,
          eventId,
          requestId: serverRequestId
        });

        const inserted = await db
          .insert(bvaEventAttendance)
          .values({
            eventId,
            membershipCode,
            sessionKey: 'main',
            checkinMethod,
            attendanceStatus: 'checked_in',
            staffEmail: actorTag,
            note: ''
          })
          .onConflictDoNothing({
            target: [
              bvaEventAttendance.eventId,
              bvaEventAttendance.membershipCode,
              bvaEventAttendance.sessionKey
            ]
          })
          .returning();

        if (inserted.length === 0) {
          // Member already checked in — return original timestamp cleanly
          const origRows = await db
            .select()
            .from(bvaEventAttendance)
            .where(
              and(
                eq(bvaEventAttendance.eventId, eventId),
                eq(bvaEventAttendance.membershipCode, membershipCode),
                eq(bvaEventAttendance.sessionKey, 'main')
              )
            )
            .limit(1);
          const orig = origRows[0];

          await db.insert(bvaEventScanEvents).values({
            eventId,
            membershipCodeRef: membershipCode,
            scanOutcome: 'duplicate',
            staffEmail: actorTag
          });

          const totalAttendance = await getUniqueAttendanceCount();
          return persistIdempotentAndRespond('duplicate', membershipCode, {
            outcome: 'duplicate',
            membershipCode,
            statusLabel: 'Already Checked In',
            originalCheckedInAt: orig ? orig.checkedInAt.toISOString() : null,
            originalCheckedInAtIst: orig ? formatIstTimestamp(orig.checkedInAt) : null,
            member: {
              membershipCode: member.membershipCode,
              fullName: member.fullName,
              wardId: member.residentialWardId,
              locality: member.locality
            },
            message: orig
              ? `Originally checked in at ${formatIstTimestamp(orig.checkedInAt)}.`
              : 'This member has already checked in for this event.',
            totalAttendance
          });
        }

        await db.insert(bvaEventScanEvents).values({
          eventId,
          membershipCodeRef: membershipCode,
          scanOutcome: 'checked_in',
          staffEmail: actorTag
        });

        const totalAttendance = await getUniqueAttendanceCount();
        return persistIdempotentAndRespond('checked_in', membershipCode, {
          outcome: 'checked_in',
          membershipCode,
          statusLabel: 'Attendance Recorded',
          attendanceId: inserted[0].id,
          checkedInAt: inserted[0].checkedInAt.toISOString(),
          checkedInAtIst: formatIstTimestamp(inserted[0].checkedInAt),
          member: {
            membershipCode: member.membershipCode,
            fullName: member.fullName,
            wardId: member.residentialWardId,
            locality: member.locality
          },
          message: `${member.fullName} checked in at ${formatIstTimestamp(inserted[0].checkedInAt)}.`,
          totalAttendance
        });
      } catch (err) {
        console.error('POST /api/event-portal/events/:eventId/check-in failed:', err);
        return res.status(503).json({
          code: 'CHECKIN_SAVE_FAILED',
          message: 'Attendance Not Saved — Please Retry'
        });
      }
    }
  );

  // ============================================================================
  // 11. COMPLETE EVENT REPORT DOWNLOAD (Excel .xlsx, PDF .pdf, CSV .csv)
  // ============================================================================
  router.post(
    '/events/:eventId/export',
    express.json({ limit: '16kb' }),
    requireCsrfSafe,
    requireEventOrganizer,
    async (req: EventPortalRequest, res) => {
      const org = req.organizer!;
      const eventId = (req.params.eventId || '').trim();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const format = body.format === 'pdf' ? 'pdf' : body.format === 'csv' ? 'csv' : 'xlsx';

      try {
        const evRows = await db.select().from(bvaEvents).where(eq(bvaEvents.eventId, eventId)).limit(1);
        const ev = evRows[0];
        if (!ev) {
          return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
        }

        const [attendanceRows, scanRows] = await Promise.all([
          db
            .select({
              id: bvaEventAttendance.id,
              membershipCode: bvaEventAttendance.membershipCode,
              fullName: bvaMemberships.fullName,
              wardId: bvaMemberships.residentialWardId,
              locality: bvaMemberships.locality,
              sessionKey: bvaEventAttendance.sessionKey,
              checkinMethod: bvaEventAttendance.checkinMethod,
              attendanceStatus: bvaEventAttendance.attendanceStatus,
              staffEmail: bvaEventAttendance.staffEmail,
              checkedInAt: bvaEventAttendance.checkedInAt,
              gender: bvaMemberships.gender,
              motherTongue: bvaMemberships.motherTongue
            })
            .from(bvaEventAttendance)
            .leftJoin(bvaMemberships, eq(bvaEventAttendance.membershipCode, bvaMemberships.membershipCode))
            .where(eq(bvaEventAttendance.eventId, eventId))
            .orderBy(desc(bvaEventAttendance.checkedInAt)),
          db
            .select({
              id: bvaEventScanEvents.id,
              membershipCodeRef: bvaEventScanEvents.membershipCodeRef,
              scanOutcome: bvaEventScanEvents.scanOutcome,
              staffEmail: bvaEventScanEvents.staffEmail,
              scannedAt: bvaEventScanEvents.scannedAt
            })
            .from(bvaEventScanEvents)
            .where(eq(bvaEventScanEvents.eventId, eventId))
            .orderBy(desc(bvaEventScanEvents.scannedAt))
        ]);

        const exportId = generateEntityId('EXP');
        const artifact = buildEventReportArtifact({
          format,
          exportId,
          event: {
            eventId: ev.eventId,
            title: ev.title,
            description: ev.description,
            venue: ev.venue,
            startAt: ev.startAt,
            endAt: ev.endAt,
            status: ev.status,
            organizerName: ev.organizerName
          },
          attendanceRows: attendanceRows as EventAttendanceRawRow[],
          scanRows: scanRows as EventScanRawRow[],
          requestedBy: org.username,
          requestedRole: 'event_organizer',
          purpose: 'Event Attendance Portal Report Download'
        });

        await db.insert(bvaExportAuditLogs).values({
          exportId,
          exportCategory: 'event_attendance',
          format,
          reportTitle: `Event Portal Report — ${ev.title} (${ev.eventId})`,
          filterSummaryJson: JSON.stringify({ eventId: ev.eventId, title: ev.title, portal: 'mobile_event_portal' }),
          selectedColumnsJson: JSON.stringify(artifact.selectedColumns),
          recordCount: artifact.stats.uniqueCheckedIn,
          purpose: 'Event Attendance Portal Report Download',
          staffEmail: `event-organizer:${org.username}`,
          staffRole: 'event_organizer',
          requestId: crypto.randomUUID()
        });

        res.setHeader('Content-Type', artifact.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${artifact.filename}"`);
        res.setHeader('X-BVA-Export-Id', exportId);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.status(200).send(artifact.buffer);
      } catch (err) {
        console.error('POST /api/event-portal/events/:eventId/export failed:', err);
        return res.status(503).json({
          code: 'EVENT_EXPORT_FAILED',
          message: 'Unable to generate the event report right now. Please try again.'
        });
      }
    }
  );

  return router;
}
