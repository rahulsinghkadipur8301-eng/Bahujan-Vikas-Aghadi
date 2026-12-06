import crypto from 'node:crypto';
import type express from 'express';

const PRIVATE_OR_LOOPBACK_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd/i
];

const DEFAULT_ALLOWED_ORIGINS = ['https://bahujan-vikas-aghadi.vercel.app'];

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding'
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'content-length'
]);

export function normalizeOrigin(raw: string | undefined | null): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function parseAllowedOrigins(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const origins = new Set<string>(DEFAULT_ALLOWED_ORIGINS);

  const candidates = [
    ...(env.ALLOWED_ORIGINS || '').split(','),
    env.PUBLIC_SITE_ORIGIN || '',
    env.APP_URL || ''
  ];

  for (const item of candidates) {
    const normalized = normalizeOrigin(item);
    if (normalized) {
      origins.add(normalized);
    }
  }

  return origins;
}

export function isPrivateOrLoopbackHostname(hostname: string): boolean {
  const cleaned = hostname.trim().toLowerCase();
  if (!cleaned) return true;
  return PRIVATE_OR_LOOPBACK_HOST_PATTERNS.some((pattern) => pattern.test(cleaned));
}

/**
 * Validates that a configured server-side Cloud Run API base URL is safe to proxy to.
 * Enforces HTTPS (with explicit opt-in for http://127.0.0.1 only during automated local tests)
 * and blocks loopback, private RFC1918, and cloud metadata addresses.
 */
export function validateCloudRunTargetUrl(
  rawUrl: string | undefined | null,
  options?: { allowLocalHttpForTesting?: boolean }
): { ok: true; baseUrl: URL } | { ok: false; reason: string } {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { ok: false, reason: 'CLOUD_RUN_API_URL is not configured.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'CLOUD_RUN_API_URL is not a valid URL.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'CLOUD_RUN_API_URL must not contain embedded credentials.' };
  }

  if (options?.allowLocalHttpForTesting && parsed.protocol === 'http:' && parsed.hostname === '127.0.0.1') {
    return { ok: true, baseUrl: new URL(parsed.origin) };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'CLOUD_RUN_API_URL must use HTTPS.' };
  }

  if (isPrivateOrLoopbackHostname(parsed.hostname)) {
    return { ok: false, reason: 'CLOUD_RUN_API_URL cannot target loopback or private network addresses.' };
  }

  if (parsed.pathname && parsed.pathname !== '/') {
    return { ok: false, reason: 'CLOUD_RUN_API_URL must be an origin without a base path.' };
  }

  return { ok: true, baseUrl: new URL(parsed.origin) };
}

/**
 * Resolves a request path safely against the validated Cloud Run origin.
 * Confines forwarding strictly to `/api/*` paths on the exact target origin.
 */
export function buildProxyTargetUrl(
  baseUrl: URL,
  originalUrl: string
): { ok: true; targetUrl: URL } | { ok: false; reason: string } {
  const raw = (originalUrl || '').trim();
  if (!raw.startsWith('/api/') && raw !== '/api') {
    return { ok: false, reason: 'Only /api/* routes may be forwarded.' };
  }
  if (raw.includes('\\') || raw.startsWith('//')) {
    return { ok: false, reason: 'Invalid proxy path.' };
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(raw, baseUrl);
  } catch {
    return { ok: false, reason: 'Malformed request URL.' };
  }

  if (targetUrl.origin !== baseUrl.origin) {
    return { ok: false, reason: 'Resolved proxy target escaped configured origin.' };
  }
  if (!targetUrl.pathname.startsWith('/api/')) {
    return { ok: false, reason: 'Normalized path escaped /api/ boundary.' };
  }

  return { ok: true, targetUrl };
}

/**
 * Strict exact-origin CORS middleware for Cloud Run API endpoints.
 * Never emits wildcard Access-Control-Allow-Origin: * on authenticated API routes.
 */
export function createStrictCorsMiddleware(env: NodeJS.ProcessEnv = process.env): express.RequestHandler {
  return (req, res, next) => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const allowedOrigins = parseAllowedOrigins(env);
    const normalizedOrigin = normalizeOrigin(originHeader);
    const isAllowed = Boolean(normalizedOrigin && allowedOrigins.has(normalizedOrigin));

    res.setHeader('Vary', 'Origin');

    if (isAllowed && normalizedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', normalizedOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With, Idempotency-Key, Accept'
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-BVA-Export-Id');
      res.setHeader('Access-Control-Max-Age', '600');
    }

    if (req.method === 'OPTIONS') {
      if (originHeader && !isAllowed) {
        return res.status(403).json({
          code: 'CORS_ORIGIN_DENIED',
          message: 'Origin is not permitted to access this API.'
        });
      }
      return res.status(204).end();
    }

    return next();
  };
}

/**
 * Optional shared proxy secret verification on Cloud Run when BVA_REQUIRE_PROXY_SECRET=true.
 * Uses constant-time comparison and allows health checks separately.
 */
export function createProxySecretMiddleware(env: NodeJS.ProcessEnv = process.env): express.RequestHandler {
  return (req, res, next) => {
    const requireSecret = (env.BVA_REQUIRE_PROXY_SECRET || '').trim().toLowerCase() === 'true';
    const expected = (env.BVA_PROXY_SHARED_SECRET || '').trim();
    if (!requireSecret || !expected) {
      return next();
    }
    if (req.method === 'OPTIONS') {
      return next();
    }
    const provided =
      typeof req.headers['x-bva-proxy-secret'] === 'string'
        ? req.headers['x-bva-proxy-secret'].trim()
        : '';
    if (!provided) {
      return res.status(403).json({
        code: 'PROXY_AUTH_REQUIRED',
        message: 'Direct access requires an authorized proxy header.'
      });
    }
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');
    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      return res.status(403).json({
        code: 'PROXY_AUTH_INVALID',
        message: 'Invalid proxy authorization header.'
      });
    }
    return next();
  };
}

async function readRawRequestBody(req: express.Request, maxBytes: number): Promise<Buffer | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }

  return await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * Transparent reverse-proxy handler used by Vercel `/api/*` to forward every request
 * to the shared Google Cloud Run API connected to the original Cloud SQL database.
 */
export function createVercelCloudRunProxyHandler(options?: {
  targetBaseUrl?: string;
  proxySecret?: string;
  timeoutMs?: number;
  maxBodyBytes?: number;
  allowLocalHttpForTesting?: boolean;
}): express.RequestHandler {
  const timeoutMs = options?.timeoutMs ?? 25_000;
  const maxBodyBytes = options?.maxBodyBytes ?? 10 * 1024 * 1024; // 10 MB for photo uploads

  return async (req, res) => {
    const rawTarget = options?.targetBaseUrl ?? process.env.CLOUD_RUN_API_URL;
    const validated = validateCloudRunTargetUrl(rawTarget, {
      allowLocalHttpForTesting: options?.allowLocalHttpForTesting
    });

    if (!validated.ok) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(503).json({
        code: 'CLOUD_RUN_BACKEND_NOT_CONFIGURED',
        message:
          'The shared Google Cloud Run API backend is not configured on this deployment. Set CLOUD_RUN_API_URL in Vercel Environment Variables.'
      });
    }

    const resolved = buildProxyTargetUrl(validated.baseUrl, req.originalUrl || req.url);
    if (!resolved.ok) {
      return res.status(400).json({
        code: 'INVALID_PROXY_PATH',
        message: resolved.reason
      });
    }

    let bodyBuf: Buffer | undefined;
    try {
      bodyBuf = await readRawRequestBody(req, maxBodyBytes);
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        return res.status(413).json({
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds maximum allowed size.'
        });
      }
      return res.status(400).json({
        code: 'INVALID_REQUEST_BODY',
        message: 'Unable to read request body.'
      });
    }

    const forwardHeaders = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      const lower = key.toLowerCase();
      if (HOP_BY_HOP_REQUEST_HEADERS.has(lower)) continue;
      if (lower === 'x-bva-proxy-secret') continue;
      if (typeof value === 'string') {
        forwardHeaders.set(key, value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          forwardHeaders.append(key, item);
        }
      }
    }

    const incomingHost =
      (typeof req.headers['x-forwarded-host'] === 'string' && req.headers['x-forwarded-host'].split(',')[0].trim()) ||
      (typeof req.headers.host === 'string' && req.headers.host.trim()) ||
      '';
    if (incomingHost) {
      forwardHeaders.set('x-forwarded-host', incomingHost);
    }
    forwardHeaders.set('x-forwarded-proto', 'https');
    forwardHeaders.set('x-bva-forwarded-by', 'vercel-cloud-run-proxy');

    const proxySecret = (options?.proxySecret ?? process.env.BVA_PROXY_SHARED_SECRET ?? '').trim();
    if (proxySecret) {
      forwardHeaders.set('x-bva-proxy-secret', proxySecret);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await fetch(resolved.targetUrl.toString(), {
        method: req.method,
        headers: forwardHeaders,
        body: bodyBuf && bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined,
        redirect: 'manual',
        signal: controller.signal
      });

      res.status(upstream.status);

      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (HOP_BY_HOP_RESPONSE_HEADERS.has(lower) || lower === 'set-cookie') return;
        res.setHeader(key, value);
      });

      const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
      if (typeof getSetCookie === 'function') {
        const cookies = getSetCookie.call(upstream.headers);
        if (cookies.length > 0) {
          res.setHeader('Set-Cookie', cookies);
        }
      } else {
        const singleCookie = upstream.headers.get('set-cookie');
        if (singleCookie) {
          res.setHeader('Set-Cookie', singleCookie);
        }
      }

      res.setHeader('X-BVA-Backend-Route', 'cloud-run-proxy');

      if (req.method === 'HEAD' || upstream.status === 204 || upstream.status === 304) {
        return res.end();
      }

      const arrayBuf = await upstream.arrayBuffer();
      return res.send(Buffer.from(arrayBuf));
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      res.setHeader('Cache-Control', 'no-store');
      return res.status(isTimeout ? 504 : 502).json({
        code: isTimeout ? 'CLOUD_RUN_TIMEOUT' : 'CLOUD_RUN_UNREACHABLE',
        message: isTimeout
          ? 'The shared BVA Cloud Run API timed out while processing the request.'
          : 'Unable to reach the shared BVA Cloud Run API.'
      });
    } finally {
      clearTimeout(timer);
    }
  };
}
