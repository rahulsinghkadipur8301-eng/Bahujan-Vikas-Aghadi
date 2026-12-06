import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { POSTGRES_SCHEMA_COMPAT_STATEMENTS } from '../db/ensureSchema.ts';
import { resolveDatabaseUrlFromEnv } from '../db/index.ts';
import { createVercelApiApp, resolveVercelApiMode } from './vercelApiApp.ts';

test('resolveVercelApiMode defaults to direct_postgres when CLOUD_RUN_API_URL is unset', () => {
  assert.equal(resolveVercelApiMode({}), 'direct_postgres');
  assert.equal(resolveVercelApiMode({ CLOUD_RUN_API_URL: '   ' }), 'direct_postgres');
  assert.equal(
    resolveVercelApiMode({ CLOUD_RUN_API_URL: 'https://bva-unified-api.a.run.app' }),
    'cloud_run_proxy'
  );
});

test('resolveDatabaseUrlFromEnv preserves strict Cloud SQL mode off-Vercel while allowing Vercel Neon/Postgres fallback', () => {
  // Non-Vercel with BVA_DB_MODE=cloudsql strictly blocks DATABASE_URL fallback
  assert.equal(
    resolveDatabaseUrlFromEnv({
      BVA_DB_MODE: 'cloudsql',
      DATABASE_URL: 'postgresql://u:p@ep-test.neon.tech/neondb'
    }),
    null
  );

  // On Vercel without Cloud SQL credentials, a stale BVA_DB_MODE=cloudsql must not break Vercel Neon/Postgres
  assert.equal(
    resolveDatabaseUrlFromEnv({
      VERCEL: '1',
      BVA_DB_MODE: 'cloudsql',
      DATABASE_URL: 'postgresql://u:p@ep-test.neon.tech/neondb'
    }),
    'postgresql://u:p@ep-test.neon.tech/neondb'
  );

  // Supports POSTGRES_URL and NEON_DATABASE_URL aliases
  assert.equal(
    resolveDatabaseUrlFromEnv({
      VERCEL: '1',
      POSTGRES_URL: 'postgresql://u:p@ep-vercel.neon.tech/neondb'
    }),
    'postgresql://u:p@ep-vercel.neon.tech/neondb'
  );
});

test('POSTGRES_SCHEMA_COMPAT_STATEMENTS ensures mobile_number_encrypted and all required BVA 7.0 & Event Portal tables', () => {
  const joined = POSTGRES_SCHEMA_COMPAT_STATEMENTS.join('\n');
  assert.match(joined, /ADD COLUMN IF NOT EXISTS mobile_number_encrypted TEXT/);
  assert.match(joined, /ADD COLUMN IF NOT EXISTS card_version INTEGER/);
  assert.match(joined, /ADD COLUMN IF NOT EXISTS qr_status TEXT/);
  assert.match(joined, /ADD COLUMN IF NOT EXISTS gender TEXT/);
  assert.match(joined, /ADD COLUMN IF NOT EXISTS mother_tongue TEXT/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_memberships/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_card_issuances/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_qr_verifications/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_staff_accounts/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_events/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_event_organizer_accounts/);
  assert.match(joined, /CREATE TABLE IF NOT EXISTS bva_event_checkin_requests/);
});

test('createVercelApiApp serves direct BVA API on Vercel without CLOUD_RUN_API_URL', async () => {
  const app = createVercelApiApp({
    env: {
      PUBLIC_SITE_ORIGIN: 'https://bahujan-vikas-aghadi.vercel.app'
    }
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/memberships/health`, {
      headers: {
        'X-Forwarded-Host': 'bahujan-vikas-aghadi.vercel.app',
        'X-Forwarded-Proto': 'https'
      }
    });
    assert.equal(healthRes.headers.get('x-bva-backend-route'), 'vercel-direct-postgres');
    const healthBody = (await healthRes.json()) as {
      code?: string;
      publicOriginConfigured?: boolean;
    };
    assert.notEqual(healthBody.code, 'CLOUD_RUN_BACKEND_NOT_CONFIGURED');
    assert.equal(healthBody.publicOriginConfigured, true);

    const wardsRes = await fetch(`http://127.0.0.1:${port}/api/memberships/wards`);
    assert.equal(wardsRes.status, 200);
    const wardsBody = (await wardsRes.json()) as { wards?: unknown[] };
    assert.ok(Array.isArray(wardsBody.wards) && wardsBody.wards.length > 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('createVercelApiApp proxies to Cloud Run when CLOUD_RUN_API_URL is configured', async () => {
  const upstream = express();
  upstream.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true, service: 'mock-cloud-run' });
  });
  const upstreamServer = http.createServer(upstream);
  await new Promise<void>((resolve) => upstreamServer.listen(0, '127.0.0.1', resolve));
  const upstreamPort = (upstreamServer.address() as { port: number }).port;

  const app = createVercelApiApp({
    env: {
      CLOUD_RUN_API_URL: `http://127.0.0.1:${upstreamPort}`
    },
    allowLocalHttpForTesting: true
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-bva-backend-route'), 'cloud-run-proxy');
    const body = (await res.json()) as { ok: boolean; service: string };
    assert.equal(body.ok, true);
    assert.equal(body.service, 'mock-cloud-run');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await new Promise<void>((resolve) => upstreamServer.close(() => resolve()));
  }
});
