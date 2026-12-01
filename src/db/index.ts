import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function getDatabaseUrl(): string | null {
  const url = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ''
  ).trim();
  return url || null;
}

export function isPostgresConfigured(): boolean {
  if (getDatabaseUrl()) {
    return true;
  }
  return Boolean(
    process.env.SQL_HOST &&
      process.env.SQL_USER &&
      process.env.SQL_PASSWORD &&
      process.env.SQL_DB_NAME
  );
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(parsed)));
}

function shouldUseSsl(connectionString: string | null): boolean | { rejectUnauthorized: boolean } {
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
  const host = (process.env.SQL_HOST || '').trim();
  // Unix socket paths (e.g. /app/cloudsql/...) do not use TLS
  if (!host || host.startsWith('/') || host === 'localhost' || host === '127.0.0.1') {
    return false;
  }
  return Boolean(process.env.VERCEL) ? { rejectUnauthorized: false } : false;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const defaultMax = process.env.VERCEL ? 5 : 20;
    const maxConnections = parseBoundedInt(process.env.PG_POOL_MAX, defaultMax, 2, 50);
    const statementTimeoutMs = parseBoundedInt(process.env.PG_STATEMENT_TIMEOUT_MS, 15000, 1000, 60000);
    const connectionTimeoutMillis = parseBoundedInt(process.env.PG_CONNECTION_TIMEOUT_MS, 15000, 2000, 30000);
    const idleTimeoutMillis = parseBoundedInt(process.env.PG_IDLE_TIMEOUT_MS, 30000, 5000, 120000);

    const connectionString = getDatabaseUrl();
    const ssl = shouldUseSsl(connectionString);

    if (connectionString) {
      global._postgresPool = new Pool({
        connectionString,
        ssl,
        max: maxConnections,
        connectionTimeoutMillis,
        idleTimeoutMillis,
        statement_timeout: statementTimeoutMs,
        query_timeout: statementTimeoutMs + 2000
      });
    } else {
      const port = process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined;
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST,
        port: Number.isInteger(port) ? port : undefined,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        ssl,
        max: maxConnections,
        connectionTimeoutMillis,
        idleTimeoutMillis,
        statement_timeout: statementTimeoutMs,
        query_timeout: statementTimeoutMs + 2000
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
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
