import express from 'express';
import { sql } from 'drizzle-orm';
import {
  db,
  getDatabaseRuntimeSummary,
  isPostgresConfigured
} from '../db/index.ts';
import {
  ensurePostgresSchemaReady,
  getSchemaCompatStatus
} from '../db/ensureSchema.ts';
import { createMembershipApiRouter, resolvePublicOrigin } from './membershipApiRouter.ts';
import { createOpsApiRouter } from './opsRouter.ts';
import { createEventPortalRouter } from './eventPortalRouter.ts';
import {
  createStrictCorsMiddleware,
  createVercelCloudRunProxyHandler
} from './cloudRunSecurity.ts';

export type VercelApiRoutingMode = 'cloud_run_proxy' | 'direct_postgres';

/**
 * Determines how the Vercel `/api/*` serverless entrypoint routes requests:
 * - If `CLOUD_RUN_API_URL` is configured, transparently forwards `/api/*` to Google Cloud Run.
 * - Otherwise (default for Vercel with its own separate Postgres/Neon database),
 *   serves the complete BVA Express API directly against Vercel's configured PostgreSQL database.
 */
export function resolveVercelApiMode(env: NodeJS.ProcessEnv = process.env): VercelApiRoutingMode {
  const cloudRunUrl = (env.CLOUD_RUN_API_URL || '').trim();
  return cloudRunUrl ? 'cloud_run_proxy' : 'direct_postgres';
}

export function createVercelApiApp(options?: {
  env?: NodeJS.ProcessEnv;
  allowLocalHttpForTesting?: boolean;
}) {
  const env = options?.env ?? process.env;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  const mode = resolveVercelApiMode(env);

  if (mode === 'cloud_run_proxy') {
    app.all(
      '/api/*',
      createVercelCloudRunProxyHandler({
        targetBaseUrl: env.CLOUD_RUN_API_URL,
        proxySecret: env.BVA_PROXY_SHARED_SECRET,
        allowLocalHttpForTesting: options?.allowLocalHttpForTesting
      })
    );
  } else {
    app.use('/api', createStrictCorsMiddleware(env));

    // Tag direct Vercel backend responses & auto-ensure PostgreSQL schema/columns once per cold start
    app.use('/api', (_req, res, next) => {
      res.setHeader('X-BVA-Backend-Route', 'vercel-direct-postgres');
      void ensurePostgresSchemaReady().finally(() => next());
    });

    app.get('/api/health', async (req, res) => {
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
        service: 'bva-vercel-api',
        runtime: 'vercel_serverless',
        database: {
          connected: dbConnected,
          configured: summary.configured,
          schemaReady,
          provider: summary.provider,
          transport: summary.transport
        },
        publicOriginConfigured: Boolean(resolvePublicOrigin(req))
      });
    });

    const membershipApi = createMembershipApiRouter();
    app.use('/api/memberships', membershipApi.router);
    app.use('/api/ops', createOpsApiRouter());
    app.use('/api/event-portal', createEventPortalRouter());
  }

  app.use((_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({
      code: 'NOT_FOUND',
      message: 'API endpoint not found.'
    });
  });

  return app;
}
