import crypto from 'node:crypto';
import express from 'express';
import { db, getDatabaseRuntimeSummary, isPostgresConfigured } from '../db/index.ts';
import { bvaQrVerifications } from '../db/schema.ts';
import { getOrCreateUser } from '../db/users.ts';
import { AuthRequest, optionalAuth } from '../middleware/auth.ts';
import {
  PostgresMembershipStore,
  validatePublicReferralCode
} from './postgresMembershipStore.ts';
import {
  MembershipRepository,
  PHOTO_OBJECT_KEY_REGEX,
  SlidingWindowRateLimiter
} from './membershipSecurity.ts';
import { recordTelemetryError } from './opsRouter.ts';
import { getLocationReferenceBundle, listVerifiedWards } from './wardSeed.ts';
import {
  isAcceptablePublicOrigin,
  normalizeBloodGroupCode,
  normalizeGenderCode,
  normalizeMembershipCode,
  normalizeMotherTongueCode
} from '../utils/membershipRules.ts';
import { computeWardSuggestions } from '../utils/wardSuggestionRules.ts';

export function resolvePublicOrigin(req?: express.Request): string | null {
  const candidates: string[] = [];

  const envOrigin = (process.env.PUBLIC_SITE_ORIGIN || process.env.APP_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (envOrigin) candidates.push(envOrigin);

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
  return null;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function extractBearerToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  const token = header.slice('Bearer '.length).trim();
  return token || undefined;
}

export function createMembershipApiRouter(options?: {
  store?: MembershipRepository;
  fallbackStoreFactory?: () => MembershipRepository;
  publicOrigin?: string | null;
  createLimitPerWindow?: number;
  lookupLimitPerWindow?: number;
  unlockLimitPerWindow?: number;
}) {
  const router = express.Router();

  let store: MembershipRepository | null = options?.store ?? null;
  let storeInitError = false;
  let usingPostgres = false;

  if (!store) {
    try {
      if (isPostgresConfigured()) {
        // Lazy pg.Pool initialization (zero startup probes, zero reconnect loops)
        store = new PostgresMembershipStore();
        usingPostgres = true;
      } else if (options?.fallbackStoreFactory) {
        store = options.fallbackStoreFactory();
      }
    } catch {
      storeInitError = true;
    }
  }

  const getOrigin = (req?: express.Request) =>
    options?.publicOrigin !== undefined ? options.publicOrigin : resolvePublicOrigin(req);

  const createLimiter = new SlidingWindowRateLimiter(
    options?.createLimitPerWindow ?? Number(process.env.MEMBERSHIP_CREATE_RATE_LIMIT || 25),
    15 * 60 * 1000
  );
  const lookupLimiter = new SlidingWindowRateLimiter(
    options?.lookupLimitPerWindow ?? Number(process.env.MEMBERSHIP_LOOKUP_RATE_LIMIT || 120),
    5 * 60 * 1000
  );
  const unlockLimiter = new SlidingWindowRateLimiter(
    options?.unlockLimitPerWindow ?? Number(process.env.MEMBERSHIP_UNLOCK_RATE_LIMIT || 12),
    15 * 60 * 1000
  );

  // Security headers for membership API routes (iframe-safe; no X-Frame-Options)
  router.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.get('/health', (req, res) => {
    const publicOrigin = getOrigin(req);
    const available = Boolean(store && !storeInitError && publicOrigin);
    const dbSummary = getDatabaseRuntimeSummary();
    res.status(available ? 200 : 503).json({
      available,
      backendConfigured: Boolean(store && !storeInitError),
      publicOriginConfigured: Boolean(publicOrigin),
      databaseProvider: usingPostgres ? dbSummary.provider : 'sqlite_fallback',
      databaseTransport: usingPostgres ? dbSummary.transport : 'local_file'
    });
  });

  // Public verified municipal ward list
  router.get('/wards', async (_req, res) => {
    try {
      const wards = await listVerifiedWards();
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.status(200).json({ wards });
    } catch {
      return res.status(503).json({
        code: 'WARDS_UNAVAILABLE',
        message: 'Verified ward list is temporarily unavailable.'
      });
    }
  });

  // Normalized verified location reference bundle (Jurisdictions -> Towns/Stations -> Localities/Aliases -> Wards)
  router.get('/locations', async (_req, res) => {
    try {
      const bundle = await getLocationReferenceBundle();
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.status(200).json(bundle);
    } catch {
      return res.status(503).json({
        code: 'LOCATIONS_UNAVAILABLE',
        message: 'Verified location directory is temporarily unavailable.'
      });
    }
  });

  // Honest address/locality-assisted Municipal Ward suggestions (applicant must always confirm)
  router.post('/suggest-wards', express.json({ limit: '16kb' }), async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const bundle = await getLocationReferenceBundle();
      const result = computeWardSuggestions(bundle, {
        jurisdictionId: typeof body.jurisdictionId === 'string' ? body.jurisdictionId : 'VVCMC',
        townId: typeof body.townId === 'string' ? body.townId : '',
        localityId: typeof body.localityId === 'string' ? body.localityId : null,
        localityText: typeof body.localityText === 'string' ? body.localityText : '',
        addressText: typeof body.addressText === 'string' ? body.addressText : '',
        pinCode: typeof body.pinCode === 'string' ? body.pinCode : ''
      });
      return res.status(200).json(result);
    } catch {
      return res.status(503).json({
        code: 'SUGGESTIONS_UNAVAILABLE',
        message: 'Ward suggestion service is temporarily unavailable.'
      });
    }
  });

  // Rate-limited public non-PII referral code verification (NEVER leaks personal details)
  router.get('/referrals/validate', async (req, res) => {
    const clientIp = getClientIp(req);
    const rate = lookupLimiter.check(`refval:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({
        valid: false,
        code: 'RATE_LIMITED',
        messageEn: 'Too many referral checks. Please wait a moment and try again.'
      });
    }
    const rawCode = typeof req.query.code === 'string' ? req.query.code : '';
    try {
      const result = await validatePublicReferralCode(rawCode);
      return res.status(200).json(result);
    } catch {
      return res.status(503).json({
        valid: false,
        normalizedCode: '',
        messageEn: 'Unable to validate referral code right now.',
        messageMr: 'संदर्भ कोड पडताळणी सध्या उपलब्ध नाही.',
        messageHi: 'संदर्भ कोड सत्यापन अभी उपलब्ध नहीं है।'
      });
    }
  });

  // Private sanitized member portrait endpoint (UUID-validated, nosniff, same-origin)
  router.get('/photos/:objectKey', async (req, res) => {
    if (!store || storeInitError) {
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service temporarily unavailable.'
      });
    }
    const objectKey = typeof req.params.objectKey === 'string' ? req.params.objectKey : '';
    if (!PHOTO_OBJECT_KEY_REGEX.test(objectKey)) {
      return res.status(404).end();
    }

    try {
      const photo = await store.getPhotoByObjectKey(objectKey);
      if (!photo) {
        return res.status(404).end();
      }
      res.setHeader('Content-Type', photo.mimeType);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      res.setHeader('ETag', `"${photo.sha256}"`);
      return res.status(200).send(photo.buffer);
    } catch {
      return res.status(503).end();
    }
  });

  router.post(
    '/',
    express.json({ limit: '1mb' }),
    optionalAuth,
    async (req: AuthRequest, res) => {
      const publicOrigin = getOrigin(req);
      if (!store || storeInitError || !publicOrigin) {
        return res.status(503).json({
          code: 'ISSUANCE_UNAVAILABLE',
          message:
            'Membership issuance service is currently unavailable due to server configuration.'
        });
      }

      const clientIp = getClientIp(req);
      const rate = createLimiter.check(clientIp);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        return res.status(429).json({
          code: 'RATE_LIMITED',
          message: 'Too many membership requests. Please wait a moment and try again.'
        });
      }

      const idempotencyKey =
        typeof req.headers['idempotency-key'] === 'string'
          ? req.headers['idempotency-key']
          : '';

      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({
          code: 'INVALID_BODY',
          message: 'Request body must be a JSON object.'
        });
      }

      try {
        let ownerFirebaseUid: string | null = null;
        if (req.user?.uid) {
          ownerFirebaseUid = req.user.uid;
          if (usingPostgres) {
            await getOrCreateUser(
              req.user.uid,
              req.user.email || '',
              typeof req.user.name === 'string' ? req.user.name : ''
            ).catch(() => {});
          }
        }

        const result = await store.createMembership({
          input: {
            fullName: typeof body.fullName === 'string' ? body.fullName : '',
            mobileNumber: typeof body.mobileNumber === 'string' ? body.mobileNumber : '',
            dateOfBirth: typeof body.dateOfBirth === 'string' ? body.dateOfBirth : '',
            bloodGroup:
              typeof body.bloodGroup === 'string' && body.bloodGroup.trim()
                ? (normalizeBloodGroupCode(body.bloodGroup) ?? (body.bloodGroup.trim() as never))
                : '',
            stationTown: typeof body.stationTown === 'string' ? body.stationTown : '',
            localityId: typeof body.localityId === 'string' ? body.localityId.trim() : null,
            locality: typeof body.locality === 'string' ? body.locality : '',
            pinCode: typeof body.pinCode === 'string' ? body.pinCode : '',
            address: typeof body.address === 'string' ? body.address : '',
            cardLanguage:
              body.cardLanguage === 'mr' ||
              body.cardLanguage === 'hi' ||
              body.cardLanguage === 'en'
                ? body.cardLanguage
                : 'mr',
            photoDataUrl: typeof body.photoDataUrl === 'string' ? body.photoDataUrl : '',
            consentVoluntary: body.consentVoluntary === true,
            consentPublicCard: body.consentPublicCard === true,
            wardJurisdiction:
              typeof body.wardJurisdiction === 'string' ? body.wardJurisdiction.trim() : 'VVCMC',
            residentialWardId:
              typeof body.residentialWardId === 'string' ? body.residentialWardId.trim() : undefined,
            residentialWardNumber:
              typeof body.residentialWardNumber === 'number' &&
              Number.isInteger(body.residentialWardNumber)
                ? body.residentialWardNumber
                : undefined,
            referralCode:
              typeof body.referralCode === 'string' ? body.referralCode.trim() : undefined,
            referralConfirmed: body.referralConfirmed !== false,
            gender:
              typeof body.gender === 'string' && body.gender.trim()
                ? (normalizeGenderCode(body.gender) ?? (body.gender.trim() as never))
                : null,
            genderSelfDescribe:
              typeof body.genderSelfDescribe === 'string' ? body.genderSelfDescribe : undefined,
            motherTongue:
              typeof body.motherTongue === 'string' && body.motherTongue.trim()
                ? (normalizeMotherTongueCode(body.motherTongue) ?? (body.motherTongue.trim() as never))
                : null,
            motherTongueOther:
              typeof body.motherTongueOther === 'string' ? body.motherTongueOther : undefined
          },
          idempotencyKey,
          publicOrigin,
          clientIp,
          ownerFirebaseUid
        });

        if (!result.ok) {
          if (result.status >= 400) {
            recordTelemetryError('POST /api/memberships', result.status, result.code).catch(() => {});
          }
          return res.status(result.status).json({
            code: result.code,
            message: result.message,
            fieldErrors: result.fieldErrors
          });
        }

        return res.status(result.created ? 201 : 200).json({
          record: result.record,
          personalAccessToken: result.personalAccessToken
        });
      } catch {
        recordTelemetryError('POST /api/memberships', 503, 'SERVICE_UNAVAILABLE').catch(() => {});
        return res.status(503).json({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Membership registration service is temporarily unavailable. Please try again.'
        });
      }
    }
  );

  // Saved card lookup by registered 10-digit mobile number (POST JSON body so mobile never leaks in URLs/logs)
  router.post(
    '/lookup-mobile',
    express.json({ limit: '4kb' }),
    async (req, res) => {
      const publicOrigin = getOrigin(req);
      if (!store || storeInitError || !publicOrigin) {
        return res.status(503).json({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Membership lookup service is temporarily unavailable.'
        });
      }

      const clientIp = getClientIp(req);
      const rate = unlockLimiter.check(`mobile-lookup:${clientIp}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        return res.status(429).json({
          code: 'RATE_LIMITED',
          message: 'Too many mobile lookup attempts. Please wait a few minutes and try again.'
        });
      }

      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
      const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber : '';

      try {
        const result = await store.lookupMembershipsByMobile(mobileNumber, publicOrigin);
        if (!result.ok) {
          return res.status(result.status).json({
            code: result.code,
            message: result.message
          });
        }
        return res.status(200).json({
          records: result.records
        });
      } catch {
        recordTelemetryError('POST /api/memberships/lookup-mobile', 503, 'SERVICE_UNAVAILABLE').catch(() => {});
        return res.status(503).json({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Membership lookup service is temporarily unavailable.'
        });
      }
    }
  );

  // Protected member-access unlock route (verifies registered mobile or linked Firebase account)
  router.post(
    '/:code/unlock',
    express.json({ limit: '16kb' }),
    optionalAuth,
    async (req: AuthRequest, res) => {
      const publicOrigin = getOrigin(req);
      if (!store || storeInitError || !publicOrigin) {
        return res.status(503).json({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Service temporarily unavailable.'
        });
      }

      const rawCode = typeof req.params.code === 'string' ? req.params.code : '';
      const clientIp = getClientIp(req);
      const rate = unlockLimiter.check(`${clientIp}:${rawCode.trim().toUpperCase()}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        return res.status(429).json({
          code: 'RATE_LIMITED',
          message: 'Too many verification attempts. Please wait a few minutes and try again.'
        });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber : '';

      try {
        const result = await store.unlockPersonalMembership({
          rawCode,
          mobileNumber,
          firebaseUid: req.user?.uid || null,
          publicOrigin
        });

        if (!result.ok) {
          return res.status(result.status).json({
            code: result.code,
            message: result.message
          });
        }

        return res.status(200).json({
          record: result.record,
          personalAccessToken: result.personalAccessToken
        });
      } catch {
        return res.status(503).json({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Service temporarily unavailable. Please try again.'
        });
      }
    }
  );

  // Protected full personal card view (requires short-lived member access token or linked Firebase owner)
  router.get('/:code/personal', optionalAuth, async (req: AuthRequest, res) => {
    const publicOrigin = getOrigin(req);
    if (!store || storeInitError || !publicOrigin) {
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service temporarily unavailable.'
      });
    }

    const clientIp = getClientIp(req);
    const rate = lookupLimiter.check(`personal:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.'
      });
    }

    const rawCode = typeof req.params.code === 'string' ? req.params.code : '';
    const bearer = extractBearerToken(req);

    try {
      const result = await store.getPersonalMembershipByCode(rawCode, publicOrigin, {
        personalAccessToken: bearer?.startsWith('bva_pat_') ? bearer : undefined,
        firebaseUid: req.user?.uid || null
      });

      if (!result.ok) {
        return res.status(result.status).json({
          code: result.code,
          message: result.message
        });
      }

      return res.status(200).json({
        record: result.record
      });
    } catch {
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service temporarily unavailable.'
      });
    }
  });

  // Strict exact-code PUBLIC read-only lookup (NEVER returns DOB, residential address, or mobile)
  router.get('/:code', async (req, res) => {
    const publicOrigin = getOrigin(req);
    if (!store || storeInitError || !publicOrigin) {
      return res.status(503).json({
        code: 'LOOKUP_UNAVAILABLE',
        message: 'Membership card lookup is temporarily unavailable.'
      });
    }

    const clientIp = getClientIp(req);
    const rate = lookupLimiter.check(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Too many lookup requests. Please wait a moment and try again.'
      });
    }

    const rawCode = typeof req.params.code === 'string' ? req.params.code : '';
    const requestId = `qr_${crypto.randomUUID().slice(0, 12)}`;
    const normalizedRef = normalizeMembershipCode(rawCode).slice(0, 48) || rawCode.slice(0, 48);

    const logPublicVerification = (result: 'valid' | 'inactive' | 'revoked' | 'invalid') => {
      if (!usingPostgres) return;
      // Non-blocking retained verification log (NO continuous location, NEVER records event attendance)
      db.insert(bvaQrVerifications)
        .values({
          membershipCode: normalizedRef || 'UNKNOWN',
          verificationResult: result,
          verificationSource: 'public_qr',
          staffEmail: null,
          eventId: null,
          requestId
        })
        .catch(() => {});
    };

    try {
      const lookup = await store.getPublicMembershipByCode(rawCode, publicOrigin);
      if (!lookup.found) {
        if (lookup.reason === 'revoked') {
          logPublicVerification('revoked');
          return res.status(404).json({
            code: 'CARD_REVOKED',
            verificationStatus: 'revoked',
            message: 'This membership card has been revoked and is no longer valid.'
          });
        }
        if (lookup.reason === 'inactive') {
          logPublicVerification('inactive');
          return res.status(404).json({
            code: 'CARD_INACTIVE',
            verificationStatus: 'inactive',
            message: 'This membership record is currently inactive.'
          });
        }
        logPublicVerification('invalid');
        return res.status(404).json({
          code: 'NOT_FOUND',
          verificationStatus: 'invalid',
          message: 'No card found for this number.'
        });
      }

      logPublicVerification('valid');
      return res.status(200).json({
        verificationStatus: 'valid',
        record: lookup.record
      });
    } catch {
      return res.status(503).json({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Membership card lookup is temporarily unavailable.'
      });
    }
  });

  // Handle oversized or malformed JSON payloads cleanly without leaking internals
  router.use(
    (
      err: { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && (err.type === 'entity.too.large' || err.status === 413)) {
        return res.status(413).json({
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Uploaded membership data exceeds the allowed size limit.'
        });
      }
      if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({
          code: 'INVALID_JSON',
          message: 'Malformed JSON request payload.'
        });
      }
      return next(err);
    }
  );

  return {
    router,
    close: async () => {
      await store?.close();
    }
  };
}
