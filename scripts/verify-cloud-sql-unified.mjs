/**
 * Read-only verification script for the Unified BVA Cloud SQL + Cloud Run + Vercel architecture.
 *
 * Usage:
 *   node scripts/verify-cloud-sql-unified.mjs --url http://localhost:3000
 *   node scripts/verify-cloud-sql-unified.mjs --url https://bahujan-vikas-aghadi.vercel.app
 *   node scripts/verify-cloud-sql-unified.mjs --url https://<your-cloud-run-service>.a.run.app
 *
 * Performs strictly READ-ONLY checks (never creates, modifies, or deletes production records).
 */

function parseTargetUrl() {
  const idx = process.argv.indexOf('--url');
  const raw = idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : 'http://localhost:3000';
  return raw.trim().replace(/\/+$/, '');
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    redirect: 'manual'
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, headers: res.headers, body };
}

async function main() {
  const baseUrl = parseTargetUrl();
  const checks = [];
  let failed = false;

  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    if (!ok) failed = true;
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
  };

  console.log(`\nRunning read-only BVA Unified Cloud SQL verification against: ${baseUrl}\n`);

  // 1. Unified API Health (/api/health)
  try {
    const r = await fetchJson(`${baseUrl}/api/health`);
    const provider = r.body?.database?.provider || 'unknown';
    const connected = Boolean(r.body?.database?.connected);
    const proxyHeader = r.headers.get('x-bva-backend-route') || 'direct';
    record(
      '1. /api/health -> Cloud SQL live connection',
      r.status === 200 && connected && provider === 'google_cloud_sql',
      `HTTP ${r.status}, connected=${connected}, provider=${provider}, transport=${r.body?.database?.transport || 'n/a'}, route=${proxyHeader}`
    );
  } catch (err) {
    record('1. /api/health -> Cloud SQL live connection', false, err instanceof Error ? err.message : 'Network error');
  }

  // 2. Membership Health (/api/memberships/health)
  try {
    const r = await fetchJson(`${baseUrl}/api/memberships/health`);
    const provider = r.body?.databaseProvider || 'unknown';
    record(
      '2. /api/memberships/health -> Google Cloud SQL (non-Neon)',
      r.status === 200 && r.body?.available === true && provider === 'google_cloud_sql',
      `HTTP ${r.status}, available=${r.body?.available}, databaseProvider=${provider}, publicOriginConfigured=${r.body?.publicOriginConfigured}`
    );
  } catch (err) {
    record('2. /api/memberships/health -> Google Cloud SQL (non-Neon)', false, err instanceof Error ? err.message : 'Network error');
  }

  // 3. Original permanent membership record BVA-1P22N + Photo check
  try {
    const r = await fetchJson(`${baseUrl}/api/memberships/BVA-1P22N`);
    const code = r.body?.record?.membershipCode;
    const ward = r.body?.record?.residentialWardId;
    const photoPath = r.body?.record?.photoDataUrl || '';
    const ok = r.status === 200 && code === 'BVA-1P22N' && r.body?.verificationStatus === 'valid';
    record(
      '3. Original membership BVA-1P22N intact & verifiable',
      ok,
      `HTTP ${r.status}, code=${code || 'none'}, ward=${ward || 'none'}, status=${r.body?.verificationStatus || 'none'}`
    );

    if (ok && photoPath.startsWith('/api/memberships/photos/')) {
      const photoRes = await fetch(`${baseUrl}${photoPath}`);
      const contentType = photoRes.headers.get('content-type') || '';
      const bytes = (await photoRes.arrayBuffer()).byteLength;
      record(
        '4. Original member photo binary loads via unified API',
        photoRes.status === 200 && contentType.startsWith('image/') && bytes > 100,
        `HTTP ${photoRes.status}, contentType=${contentType}, bytes=${bytes}`
      );
    } else {
      record('4. Original member photo binary loads via unified API', false, 'Photo URL missing from BVA-1P22N response');
    }
  } catch (err) {
    record('3. Original membership BVA-1P22N intact & verifiable', false, err instanceof Error ? err.message : 'Network error');
  }

  // 5. Verified Wards seeded in original Cloud SQL
  try {
    const r = await fetchJson(`${baseUrl}/api/memberships/wards`);
    const count = Array.isArray(r.body?.wards) ? r.body.wards.length : 0;
    record(
      '5. Verified municipal wards loaded from Cloud SQL',
      r.status === 200 && count >= 19,
      `HTTP ${r.status}, wardsCount=${count}`
    );
  } catch (err) {
    record('5. Verified municipal wards loaded from Cloud SQL', false, err instanceof Error ? err.message : 'Network error');
  }

  // 6. Ops / Admin Portal auth bootstrap check (verifies existing staff accounts are preserved -> login mode, NOT signup)
  try {
    const r = await fetchJson(`${baseUrl}/api/ops/bootstrap-status`);
    const hasStaff = Boolean(
      r.body?.needsOwnerClaim === false ||
        r.body?.hasOwner ||
        r.body?.hasSystemOwner ||
        r.body?.bootstrapped ||
        r.body?.requiresBootstrap === false ||
        r.body?.needsBootstrap === false
    );
    record(
      '6. Admin Ops portal sees preserved Cloud SQL staff accounts',
      r.status === 200 && hasStaff,
      `HTTP ${r.status}, payload=${JSON.stringify(r.body)}`
    );
  } catch (err) {
    record('6. Admin Ops portal sees preserved Cloud SQL staff accounts', false, err instanceof Error ? err.message : 'Network error');
  }

  // 7. Event Attendance Portal auth status endpoint reachable
  try {
    const r = await fetchJson(`${baseUrl}/api/event-portal/auth/status`);
    record(
      '7. Event Attendance Portal API reachable on shared backend',
      r.status === 200 && typeof r.body?.authenticated === 'boolean',
      `HTTP ${r.status}, authenticated=${r.body?.authenticated}, needsSetup=${r.body?.needsSetup}`
    );
  } catch (err) {
    record('7. Event Attendance Portal API reachable on shared backend', false, err instanceof Error ? err.message : 'Network error');
  }

  console.log(`\nSummary: ${checks.filter((c) => c.ok).length}/${checks.length} checks passed.\n`);
  if (failed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Verification failed:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
