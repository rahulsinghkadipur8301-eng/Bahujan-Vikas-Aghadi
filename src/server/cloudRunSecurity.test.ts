import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  buildProxyTargetUrl,
  createProxySecretMiddleware,
  createStrictCorsMiddleware,
  createVercelCloudRunProxyHandler,
  parseAllowedOrigins,
  validateCloudRunTargetUrl
} from './cloudRunSecurity.ts';

test('validateCloudRunTargetUrl enforces HTTPS and blocks SSRF private/loopback/metadata hosts', () => {
  const valid = validateCloudRunTargetUrl('https://bva-unified-api-abc123-el.a.run.app/');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.baseUrl.origin, 'https://bva-unified-api-abc123-el.a.run.app');
  }

  for (const bad of [
    '',
    'http://bva-unified-api.a.run.app',
    'https://localhost:8080',
    'https://127.0.0.1:8080',
    'https://169.254.169.254',
    'https://10.0.0.5',
    'https://192.168.1.10',
    'https://user:pass@bva-api.a.run.app',
    'https://bva-api.a.run.app/subpath'
  ]) {
    const res = validateCloudRunTargetUrl(bad);
    assert.equal(res.ok, false, `Expected ${bad} to be rejected`);
  }
});

test('buildProxyTargetUrl confines forwarding strictly to /api/* on the configured origin', () => {
  const base = new URL('https://bva-api.a.run.app');
  const ok = buildProxyTargetUrl(base, '/api/memberships/BVA-1P22N?format=json');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.targetUrl.toString(), 'https://bva-api.a.run.app/api/memberships/BVA-1P22N?format=json');
  }

  for (const badPath of ['/', '/healthz', '//evil.example/api/x', '/api/../secret', '/api\\test']) {
    const res = buildProxyTargetUrl(base, badPath);
    assert.equal(res.ok, false, `Expected path ${badPath} to be rejected`);
  }
});

test('parseAllowedOrigins includes Vercel production origin and explicit env origins without wildcards', () => {
  const allowed = parseAllowedOrigins({
    ALLOWED_ORIGINS: 'https://preview.example.org, *, javascript:alert(1), https://ais-dev.run.app/path',
    PUBLIC_SITE_ORIGIN: 'https://bahujan-vikas-aghadi.vercel.app'
  });
  assert.equal(allowed.has('https://bahujan-vikas-aghadi.vercel.app'), true);
  assert.equal(allowed.has('https://preview.example.org'), true);
  assert.equal(allowed.has('https://ais-dev.run.app'), true);
  assert.equal(allowed.has('*'), false);
});

test('Vercel Cloud Run proxy forwards JSON, headers, binary responses, Set-Cookie, and blocks missing config', async () => {
  // 1. Mock Cloud Run upstream server
  const upstreamApp = express();
  upstreamApp.use(express.json());
  upstreamApp.use(
    '/api',
    createStrictCorsMiddleware({
      ALLOWED_ORIGINS: 'https://bahujan-vikas-aghadi.vercel.app'
    })
  );
  upstreamApp.use(
    '/api',
    createProxySecretMiddleware({
      BVA_REQUIRE_PROXY_SECRET: 'true',
      BVA_PROXY_SHARED_SECRET: 'test-shared-secret-value-123456'
    })
  );

  upstreamApp.post('/api/event-portal/auth/login', (req, res) => {
    res.setHeader('Set-Cookie', [
      'bva_event_session=tok123; Path=/api/event-portal; HttpOnly; SameSite=None; Secure'
    ]);
    res.status(200).json({
      ok: true,
      receivedUser: req.body?.username,
      forwardedHost: req.headers['x-forwarded-host'],
      forwardedBy: req.headers['x-bva-forwarded-by']
    });
  });

  upstreamApp.get('/api/memberships/photos/sample', (_req, res) => {
    res.setHeader('Content-Type', 'image/jpeg');
    res.status(200).send(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]));
  });

  const upstreamServer = http.createServer(upstreamApp);
  await new Promise<void>((resolve) => upstreamServer.listen(0, '127.0.0.1', resolve));
  const upstreamPort = (upstreamServer.address() as { port: number }).port;
  const upstreamBase = `http://127.0.0.1:${upstreamPort}`;

  // 2. Mock Vercel proxy app
  const proxyApp = express();
  proxyApp.all(
    '/api/*',
    createVercelCloudRunProxyHandler({
      targetBaseUrl: upstreamBase,
      proxySecret: 'test-shared-secret-value-123456',
      allowLocalHttpForTesting: true
    })
  );
  const proxyServer = http.createServer(proxyApp);
  await new Promise<void>((resolve) => proxyServer.listen(0, '127.0.0.1', resolve));
  const proxyPort = (proxyServer.address() as { port: number }).port;
  const proxyBase = `http://127.0.0.1:${proxyPort}`;

  // 3. Unconfigured Vercel proxy refuses to fall back to Neon (503)
  const unconfiguredApp = express();
  unconfiguredApp.all('/api/*', createVercelCloudRunProxyHandler({ targetBaseUrl: '' }));
  const unconfiguredServer = http.createServer(unconfiguredApp);
  await new Promise<void>((resolve) => unconfiguredServer.listen(0, '127.0.0.1', resolve));
  const unconfiguredPort = (unconfiguredServer.address() as { port: number }).port;

  try {
    // Test POST JSON + Set-Cookie + Proxy Secret + X-Forwarded-Host
    const loginRes = await fetch(`${proxyBase}/api/event-portal/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Host': 'bahujan-vikas-aghadi.vercel.app'
      },
      body: JSON.stringify({ username: 'bva_events' })
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.headers.get('x-bva-backend-route'), 'cloud-run-proxy');
    assert.ok((loginRes.headers.get('set-cookie') || '').includes('bva_event_session=tok123'));
    const loginJson = (await loginRes.json()) as {
      ok: boolean;
      receivedUser: string;
      forwardedHost: string;
      forwardedBy: string;
    };
    assert.equal(loginJson.ok, true);
    assert.equal(loginJson.receivedUser, 'bva_events');
    assert.equal(loginJson.forwardedHost, 'bahujan-vikas-aghadi.vercel.app');
    assert.equal(loginJson.forwardedBy, 'vercel-cloud-run-proxy');

    // Test binary photo passthrough
    const photoRes = await fetch(`${proxyBase}/api/memberships/photos/sample`);
    assert.equal(photoRes.status, 200);
    assert.equal(photoRes.headers.get('content-type'), 'image/jpeg');
    const photoBytes = new Uint8Array(await photoRes.arrayBuffer());
    assert.deepEqual(Array.from(photoBytes), [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    // Test direct upstream call without proxy secret gets rejected with 403
    const directRes = await fetch(`${upstreamBase}/api/memberships/photos/sample`);
    assert.equal(directRes.status, 403);

    // Test unconfigured Vercel proxy returns 503 CLOUD_RUN_BACKEND_NOT_CONFIGURED
    const unconfRes = await fetch(`http://127.0.0.1:${unconfiguredPort}/api/memberships/health`);
    assert.equal(unconfRes.status, 503);
    const unconfJson = (await unconfRes.json()) as { code: string };
    assert.equal(unconfJson.code, 'CLOUD_RUN_BACKEND_NOT_CONFIGURED');
  } finally {
    await new Promise<void>((resolve) => proxyServer.close(() => resolve()));
    await new Promise<void>((resolve) => upstreamServer.close(() => resolve()));
    await new Promise<void>((resolve) => unconfiguredServer.close(() => resolve()));
  }
});
