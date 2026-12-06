import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { closePostgresPool, db, getDatabaseRuntimeSummary, isPostgresConfigured } from './src/db/index.ts';
import { ensurePostgresSchemaReady, getSchemaCompatStatus } from './src/db/ensureSchema.ts';
import { MembershipStore } from './src/server/membershipStore.ts';
import { createMembershipApiRouter, resolvePublicOrigin } from './src/server/membershipApiRouter.ts';
import { createOpsApiRouter } from './src/server/opsRouter.ts';
import { createEventPortalRouter } from './src/server/eventPortalRouter.ts';
import {
  createProxySecretMiddleware,
  createStrictCorsMiddleware
} from './src/server/cloudRunSecurity.ts';

export { createMembershipApiRouter } from './src/server/membershipApiRouter.ts';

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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  const IS_API_ONLY = (process.env.API_ONLY || '').trim().toLowerCase() === 'true';

  // Cloud Run startup/liveness probe + unified API health check (no secrets or PII)
  const handleSystemHealth = async (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const summary = getDatabaseRuntimeSummary();
    let dbConnected = false;
    let schemaReady = getSchemaCompatStatus().ready;
    if (isPostgresConfigured()) {
      try {
        await db.execute(sql`SELECT 1`);
        dbConnected = true;
        if (!schemaReady) {
          schemaReady = await ensurePostgresSchemaReady();
        }
      } catch {
        dbConnected = false;
      }
    }
    const ok = summary.configured && dbConnected;
    return res.status(ok ? 200 : 503).json({
      ok,
      service: 'bva-unified-api',
      runtime: process.env.K_SERVICE ? 'google_cloud_run' : 'node_server',
      apiOnly: IS_API_ONLY,
      database: {
        connected: dbConnected,
        configured: summary.configured,
        schemaReady,
        provider: summary.provider,
        transport: summary.transport
      },
      publicOriginConfigured: Boolean(resolvePublicOrigin(req))
    });
  };

  app.get('/healthz', (req, res) => {
    void handleSystemHealth(req, res);
  });

  app.use('/api', createStrictCorsMiddleware());
  app.use('/api', createProxySecretMiddleware());
  app.use('/api', (_req, _res, next) => {
    if (isPostgresConfigured()) {
      void ensurePostgresSchemaReady().finally(() => next());
    } else {
      next();
    }
  });

  app.get('/api/health', (req, res) => {
    void handleSystemHealth(req, res);
  });

  const membershipApi = createMembershipApiRouter({
    fallbackStoreFactory: () => {
      const dbPath =
        process.env.MEMBERSHIP_DB_PATH ||
        path.resolve(process.cwd(), 'data', 'bva_memberships.sqlite');
      return new MembershipStore({ dbPath });
    }
  });
  app.use('/api/memberships', membershipApi.router);
  app.use('/api/ops', createOpsApiRouter());
  app.use('/api/event-portal', createEventPortalRouter());

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let viteReadyPromise: Promise<void> | null = null;

  if (IS_API_ONLY) {
    app.get('/', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({
        service: 'bva-unified-api',
        status: 'running',
        health: '/api/health'
      });
    });
    app.use((_req, res) => {
      res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
    });
  } else if (!IS_PROD) {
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
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        }
      })
    );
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
      await closePostgresPool();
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
