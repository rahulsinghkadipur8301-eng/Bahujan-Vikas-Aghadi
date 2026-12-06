import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export interface DatabaseRuntimeSummary {
  configured: boolean;
  provider: 'google_cloud_sql' | 'postgres_url' | 'unconfigured';
  transport: 'unix_socket' | 'tcp' | 'none';
}

function resolveCloudSqlHost(): string | null {
  const explicitHost = (process.env.SQL_HOST || '').trim();
  if (explicitHost) return explicitHost;
  const connName = (process.env.CLOUD_SQL_CONNECTION_NAME || '').trim();
  if (connName) {
    return `/cloudsql/${connName.replace(/^\/+/, '')}`;
  }
  return null;
}

function hasCloudSqlConfig(): boolean {
  return Boolean(
    resolveCloudSqlHost() &&
      (process.env.SQL_USER || '').trim() &&
      (process.env.SQL_PASSWORD || '').trim() &&
      (process.env.SQL_DB_NAME || '').trim()
  );
}

export function resolveDatabaseUrlFromEnv(env: NodeJS.ProcessEnv = process.env): string | null {
  const hasCloudSql = Boolean(
    ((env.SQL_HOST || '').trim() || (env.CLOUD_SQL_CONNECTION_NAME || '').trim()) &&
      (env.SQL_USER || '').trim() &&
      (env.SQL_PASSWORD || '').trim() &&
      (env.SQL_DB_NAME || '').trim()
  );
  // Never fall back to DATABASE_URL / POSTGRES_URL when Cloud SQL vars are configured,
  // or when Cloud SQL mode is explicitly forced outside Vercel serverless.
  const dbMode = (env.BVA_DB_MODE || '').trim().toLowerCase();
  if (hasCloudSql || (dbMode === 'cloudsql' && !env.VERCEL)) {
    return null;
  }
  const url = (
    env.DATABASE_URL ||
    env.POSTGRES_URL ||
    env.POSTGRES_PRISMA_URL ||
    env.DATABASE_URL_UNPOOLED ||
    env.POSTGRES_URL_NON_POOLING ||
    env.NEON_DATABASE_URL ||
    env.STORAGE_DATABASE_URL ||
    env.STORAGE_POSTGRES_URL ||
    ''
  ).trim();
  return url || null;
}

function getDatabaseUrl(): string | null {
  return resolveDatabaseUrlFromEnv(process.env);
}

export function getDatabaseRuntimeSummary(): DatabaseRuntimeSummary {
  if (hasCloudSqlConfig()) {
    const host = resolveCloudSqlHost() || '';
    return {
      configured: true,
      provider: 'google_cloud_sql',
      transport: host.startsWith('/') ? 'unix_socket' : 'tcp'
    };
  }
  const url = getDatabaseUrl();
  if (url) {
    return {
      configured: true,
      provider: 'postgres_url',
      transport: 'tcp'
    };
  }
  return {
    configured: false,
    provider: 'unconfigured',
    transport: 'none'
  };
}

export function isPostgresConfigured(): boolean {
  return hasCloudSqlConfig() || Boolean(getDatabaseUrl());
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(parsed)));
}

function shouldUseSsl(connectionString: string | null, resolvedHost: string | null): boolean | { rejectUnauthorized: boolean } {
  const explicit = (process.env.PG_SSL || '').trim().toLowerCase();
  if (explicit === 'false' || explicit === '0' || explicit === 'disable') return false;
  if (explicit === 'true' || explicit === '1' || explicit === 'require') {
    return { rejectUnauthorized: false };
  }
  if (connectionString) {
    const lower = connectionString.toLowerCase();
    if (lower.includes('sslmode=disable') || lower.includes('localhost') || lower.includes('127.0.0.1')) {
      return false;
    }
    if (lower.includes('sslmode=require') || lower.includes('sslmode=verify') || Boolean(process.env.VERCEL)) {
      return { rejectUnauthorized: false };
    }
    return false;
  }
  const host = (resolvedHost || '').trim();
  // Cloud SQL Auth Proxy Unix sockets (/cloudsql/... or /app/cloudsql/...) encrypt via IAM mTLS outside pg SSL
  if (!host || host.startsWith('/') || host === 'localhost' || host === '127.0.0.1') {
    return false;
  }
  return Boolean(process.env.VERCEL) ? { rejectUnauthorized: false } : false;
}

function isExpectedIdleDisconnect(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: unknown; message?: unknown };
  const code = typeof record.code === 'string' ? record.code : '';
  const message = typeof record.message === 'string' ? record.message : '';
  return (
    code === 'ECONNRESET' ||
    code === 'EPIPE' ||
    code === 'ETIMEDOUT' ||
    code === '57P01' ||
    code === '57P02' ||
    code === '57P03' ||
    code === '08003' ||
    code === '08006' ||
    /connection terminated unexpectedly/i.test(message) ||
    /terminating connection due to administrator command/i.test(message) ||
    /server closed the connection unexpectedly/i.test(message)
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const defaultMax = process.env.VERCEL ? 5 : 20;
    const maxConnections = parseBoundedInt(process.env.PG_POOL_MAX, defaultMax, 2, 50);
    const statementTimeoutMs = parseBoundedInt(process.env.PG_STATEMENT_TIMEOUT_MS, 15000, 1000, 60000);
    const connectionTimeoutMillis = parseBoundedInt(process.env.PG_CONNECTION_TIMEOUT_MS, 15000, 2000, 30000);
    // Keep default idle timeout short (10s) so idle sockets close cleanly before Cloud SQL scale-to-zero / proxy drop.
    const idleTimeoutMillis = parseBoundedInt(process.env.PG_IDLE_TIMEOUT_MS, 10000, 2000, 120000);

    const cloudSqlHost = hasCloudSqlConfig() ? resolveCloudSqlHost() : null;
    const connectionString = cloudSqlHost ? null : getDatabaseUrl();
    const ssl = shouldUseSsl(connectionString, cloudSqlHost);

    if (connectionString) {
      global._postgresPool = new Pool({
        connectionString,
        ssl,
        max: maxConnections,
        connectionTimeoutMillis,
        idleTimeoutMillis,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000,
        statement_timeout: statementTimeoutMs,
        query_timeout: statementTimeoutMs + 2000
      });
    } else {
      const port = process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined;
      const isUnixSocket = Boolean(cloudSqlHost && cloudSqlHost.startsWith('/'));
      global._postgresPool = new Pool({
        host: cloudSqlHost || process.env.SQL_HOST,
        port: !isUnixSocket && Number.isInteger(port) ? port : undefined,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        ssl,
        max: maxConnections,
        connectionTimeoutMillis,
        idleTimeoutMillis,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000,
        statement_timeout: statementTimeoutMs,
        query_timeout: statementTimeoutMs + 2000
      });
    }

    global._postgresPool.on('error', (err) => {
      if (isExpectedIdleDisconnect(err)) {
        // Cloud SQL scale-to-zero / proxy idle disconnects are expected; pg.Pool automatically
        // discards the stale idle client and creates a fresh connection on the next query.
        console.warn('[pg-pool] Idle database connection closed by server/proxy; pool will reconnect on next query.');
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      const code =
        err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
          ? ` (code=${(err as { code: string }).code})`
          : '';
      console.error(`[pg-pool] SQL pool client error: ${message}${code}`);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });

export function getPostgresPoolStats() {
  const activePool = global._postgresPool;
  const defaultMax = process.env.VERCEL ? 5 : 20;
  return {
    configuredMax: parseBoundedInt(process.env.PG_POOL_MAX, defaultMax, 2, 50),
    statementTimeoutMs: parseBoundedInt(process.env.PG_STATEMENT_TIMEOUT_MS, 15000, 1000, 60000),
    totalCount: activePool?.totalCount ?? 0,
    idleCount: activePool?.idleCount ?? 0,
    waitingCount: activePool?.waitingCount ?? 0
  };
}

export const closePostgresPool = async () => {
  if (global._postgresPool) {
    await global._postgresPool.end().catch(() => {});
    global._postgresPool = undefined;
  }
};
