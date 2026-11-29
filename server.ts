import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { isPostgresConfigured } from './src/db/index.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { AuthRequest, optionalAuth } from './src/middleware/auth.ts';
import { MembershipStore } from './src/server/membershipStore.ts';
import { PostgresMembershipStore } from './src/server/postgresMembershipStore.ts';
import {
  MembershipRepository,
  PHOTO_OBJECT_KEY_REGEX,
  SlidingWindowRateLimiter
} from './src/server/membershipSecurity.ts';
import { isAcceptablePublicOrigin } from './src/utils/membershipRules.ts';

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
            locality: typeof body.locality === 'string' ? body.locality : '',
            address: typeof body.address === 'string' ? body.address : '',
            cardLanguage:
              body.cardLanguage === 'mr' ||
              body.cardLanguage === 'hi' ||
              body.cardLanguage === 'en'
                ? body.cardLanguage
                : 'mr',
            photoDataUrl: typeof body.photoDataUrl === 'string' ? body.photoDataUrl : '',
            consentVoluntary: body.consentVoluntary === true,
            consentPublicCard: body.consentPublicCard === true
          },
          idempotencyKey,
          publicOrigin,
          clientIp,
          ownerFirebaseUid
        });

        if (!result.ok) {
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

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let viteReadyPromise: Promise<void> | null = null;

  if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    viteReadyPromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        watch: hmrDisabled ? null : {}
      },
      appType: 'spa'
    }).then((vite) => {
      viteServer = vite;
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
