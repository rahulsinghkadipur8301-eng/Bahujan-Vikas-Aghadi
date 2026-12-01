import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { isPostgresConfigured } from './src/db/index.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { AuthRequest, optionalAuth } from './src/middleware/auth.ts';
import { MembershipStore } from './src/server/membershipStore.ts';
import {
  PostgresMembershipStore,
  validatePublicReferralCode
} from './src/server/postgresMembershipStore.ts';
import {
  MembershipRepository,
  PHOTO_OBJECT_KEY_REGEX,
  SlidingWindowRateLimiter
} from './src/server/membershipSecurity.ts';
import { createOpsApiRouter, recordTelemetryError } from './src/server/opsRouter.ts';
import { getLocationReferenceBundle, listVerifiedWards } from './src/server/wardSeed.ts';
import { isAcceptablePublicOrigin } from './src/utils/membershipRules.ts';
import { computeWardSuggestions } from './src/utils/wardSuggestionRules.ts';

function resolveServerPort(): number {
  const portFlagIndex = process.argv.indexOf('--port');
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    const cliPort = Number(process.argv[portFlagIndex + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0 && cliPort < 65536) {
      return cliPort;
    }
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  if (Number.isInteger(envPort) && envPort > 0 && envPort < 65536) {
    if (nginxPort && envPort === nginxPort && defaultAppPort && defaultAppPort !== nginxPort) {
      return defaultAppPort;
    }
    return envPort;
  }
  return defaultAppPort;
}

const PORT = resolveServerPort();
const IS_PROD = process.env.NODE_ENV === 'production';

function resolvePublicOrigin(): string | null {
  const configured = (process.env.PUBLIC_SITE_ORIGIN || process.env.APP_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (configured && isAcceptablePublicOrigin(configured)) {
    return configured;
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
      } else {
        const dbPath =
          process.env.MEMBERSHIP_DB_PATH ||
          path.resolve(process.cwd(), 'data', 'bva_memberships.sqlite');
        store = new MembershipStore({ dbPath });
      }
    } catch {
      storeInitError = true;
    }
  }

  const getOrigin = () =>
    options?.publicOrigin !== undefined ? options.publicOrigin : resolvePublicOrigin();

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

  router.get('/health', (_req, res) => {
    const publicOrigin = getOrigin();
    const available = Boolean(store && !storeInitError && publicOrigin);
    res.status(available ? 200 : 503).json({
      available,
      backendConfigured: Boolean(store && !storeInitError),
      publicOriginConfigured: Boolean(publicOrigin)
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
      const publicOrigin = getOrigin();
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
            referralConfirmed: body.referralConfirmed !== false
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

  // Protected member-access unlock route (verifies registered mobile or linked Firebase account)
  router.post(
    '/:code/unlock',
    express.json({ limit: '16kb' }),
    optionalAuth,
    async (req: AuthRequest, res) => {
      const publicOrigin = getOrigin();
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
    const publicOrigin = getOrigin();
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
    const publicOrigin = getOrigin();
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
    try {
      const lookup = await store.getPublicMembershipByCode(rawCode, publicOrigin);
      if (!lookup.found) {
        return res.status(404).json({
          code: 'NOT_FOUND',
          message: 'No card found for this number.'
        });
      }

      return res.status(200).json({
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  const membershipApi = createMembershipApiRouter();
  app.use('/api/memberships', membershipApi.router);
  app.use('/api/ops', createOpsApiRouter());

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let viteReadyPromise: Promise<void> | null = null;

  if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    // In Vite 8 middlewareMode with HMR disabled, Vite still injects `/@vite/client`
    // and unconditionally opens a WebSocket to port 24678 (which is blocked by Cloud Run / proxy),
    // causing `[vite] failed to connect to websocket` and an Unhandled Rejection on every page load.
    // Disable both `hmr` and `ws` on the Vite server AND serve a standards-compliant `/@vite/client`
    // ESM shim that preserves env defines, CSS `updateStyle`/`removeStyle`, `injectQuery`,
    // `createHotContext`, and `ErrorOverlay` with ZERO WebSocket connections.
    const viteClientNoWsShim = [
      'import "/node_modules/vite/dist/client/env.mjs";',
      'const sheetsMap = new Map();',
      'const linkSheetsMap = new Map();',
      'if ("document" in globalThis) {',
      '  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {',
      '    const id = el.getAttribute("data-vite-dev-id");',
      '    if (id) sheetsMap.set(id, el);',
      '  });',
      '  document.querySelectorAll(\'link[rel="stylesheet"][data-vite-dev-id]\').forEach((el) => {',
      '    const id = el.getAttribute("data-vite-dev-id");',
      '    if (id) linkSheetsMap.set(id, el);',
      '  });',
      '}',
      'let lastInsertedStyle;',
      'export function updateStyle(id, content) {',
      '  if (linkSheetsMap.has(id)) return;',
      '  let style = sheetsMap.get(id);',
      '  if (!style) {',
      '    style = document.createElement("style");',
      '    style.setAttribute("type", "text/css");',
      '    style.setAttribute("data-vite-dev-id", id);',
      '    style.textContent = content;',
      '    if (!lastInsertedStyle) {',
      '      document.head.appendChild(style);',
      '      setTimeout(() => { lastInsertedStyle = undefined; }, 0);',
      '    } else {',
      '      lastInsertedStyle.insertAdjacentElement("afterend", style);',
      '    }',
      '    lastInsertedStyle = style;',
      '  } else if (style.textContent !== content) {',
      '    style.textContent = content;',
      '  }',
      '  sheetsMap.set(id, style);',
      '}',
      'export function removeStyle(id) {',
      '  if (linkSheetsMap.has(id)) {',
      '    document.querySelectorAll(\'link[rel="stylesheet"][data-vite-dev-id="\' + CSS.escape(id) + \'"]\').forEach((el) => el.remove());',
      '    linkSheetsMap.delete(id);',
      '  }',
      '  const style = sheetsMap.get(id);',
      '  if (style) {',
      '    document.head.removeChild(style);',
      '    sheetsMap.delete(id);',
      '  }',
      '}',
      'export function createHotContext() {',
      '  return {',
      '    data: {},',
      '    accept() {},',
      '    acceptExports() {},',
      '    dispose() {},',
      '    prune() {},',
      '    decline() {},',
      '    invalidate() {},',
      '    on() {},',
      '    off() {},',
      '    send() {}',
      '  };',
      '}',
      'export function injectQuery(url, queryToInject) {',
      '  if (url[0] !== "." && url[0] !== "/") return url;',
      '  const pathname = url.replace(/[?#].*$/, "");',
      '  const { search, hash } = new URL(url, "http://vite.dev");',
      '  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");',
      '}',
      'export class ErrorOverlay extends (globalThis.HTMLElement || class {}) {}',
      ''
    ].join('\n');

    viteReadyPromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: hmrDisabled ? null : {}
      },
      appType: 'spa'
    }).then((vite) => {
      viteServer = vite;
    });

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(viteClientNoWsShim);
    });

    app.use(async (req, res, next) => {
      try {
        if (!viteServer && viteReadyPromise) {
          await viteReadyPromise;
        }
        if (viteServer) {
          viteServer.middlewares(req, res, next);
        } else {
          next();
        }
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      return res.status(404).send('Build output not found.');
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`BVA server listening on http://0.0.0.0:${PORT}`);
  });

  if (viteReadyPromise) {
    viteReadyPromise.catch((err) => {
      console.error('Vite middleware init error:', err instanceof Error ? err.message : 'unknown error');
    });
  }

  const shutdown = () => {
    server.close(async () => {
      if (viteServer) {
        await viteServer.close().catch(() => {});
      }
      await membershipApi.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]).endsWith(`${path.sep}server.ts`);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : 'unknown error');
    process.exit(1);
  });
}
