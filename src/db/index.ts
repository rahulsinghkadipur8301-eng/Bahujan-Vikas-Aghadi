import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function isPostgresConfigured(): boolean {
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

export const createPool = () => {
  if (!global._postgresPool) {
    const maxConnections = parseBoundedInt(process.env.PG_POOL_MAX, 20, 4, 50);
    const statementTimeoutMs = parseBoundedInt(process.env.PG_STATEMENT_TIMEOUT_MS, 15000, 1000, 60000);
    const connectionTimeoutMillis = parseBoundedInt(process.env.PG_CONNECTION_TIMEOUT_MS, 15000, 2000, 30000);
    const idleTimeoutMillis = parseBoundedInt(process.env.PG_IDLE_TIMEOUT_MS, 30000, 5000, 120000);

    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: maxConnections,
      connectionTimeoutMillis,
      idleTimeoutMillis,
      statement_timeout: statementTimeoutMs,
      query_timeout: statementTimeoutMs + 2000
    });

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
  return {
    configuredMax: parseBoundedInt(process.env.PG_POOL_MAX, 20, 4, 50),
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
