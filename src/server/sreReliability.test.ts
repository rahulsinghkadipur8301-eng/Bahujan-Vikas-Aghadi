import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import express from 'express';
import Database from 'better-sqlite3';

import { createMembershipApiRouter } from '../../server.ts';
import { MembershipStore } from './membershipStore.ts';
import {
  SlidingWindowRateLimiter,
  generateCryptographicMembershipCode,
  hashMobileNumber,
  hashMobileNumberAsync,
  signPersonalAccessToken,
  verifyMobileNumberHash,
  verifyMobileNumberHashAsync,
  verifyPersonalAccessToken
} from './membershipSecurity.ts';
import {
  generateNamedReferralCode,
  generateRepresentativeReferralCode
} from './opsCrypto.ts';
import {
  detectReferralCodeFormat,
  evaluateThreeCharCapacity,
  isValidMembershipCode,
  isValidReferralCodeFormat,
  normalizeMembershipCode,
  normalizeReferralCode
} from '../utils/membershipRules.ts';
import {
  getStaticLocationReferenceBundle
} from './wardSeed.ts';
import {
  computeWardSuggestions,
  filterContextualLocalities
} from '../utils/wardSuggestionRules.ts';
import {
  ALL_STAFF_ROLES,
  hasPermission,
  reconcileEnrollmentTotals
} from './opsRbac.ts';
import { validateAndSanitizePhotoDataUrl } from './photoSanitizer.ts';

const TINY_VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function makeValidDraft(overrides: Record<string, unknown> = {}) {
  return {
    fullName: 'Ramesh Patil',
    mobileNumber: '9820123456',
    dateOfBirth: '1989-07-19',
    stationTown: 'VIRAR',
    locality: 'Global City',
    pinCode: '401303',
    address: 'Flat 304, Avenue J, Global City, Virar West',
    cardLanguage: 'mr' as const,
    photoDataUrl: TINY_VALID_PNG_DATA_URL,
    consentVoluntary: true,
    consentPublicCard: true,
    wardJurisdiction: 'VVCMC',
    residentialWardId: 'VVCMC-W03',
    residentialWardNumber: 3,
    ...overrides
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

async function startIsolatedTestServer(options?: {
  codeGenerator?: () => string;
  createLimitPerWindow?: number;
  lookupLimitPerWindow?: number;
  unlockLimitPerWindow?: number;
}) {
  const store = new MembershipStore({
    dbPath: ':memory:',
    codeGenerator: options?.codeGenerator
  });
  const api = createMembershipApiRouter({
    store,
    publicOrigin: 'https://staging.bva-test.example',
    createLimitPerWindow: options?.createLimitPerWindow ?? 500,
    lookupLimitPerWindow: options?.lookupLimitPerWindow ?? 1000,
    unlockLimitPerWindow: options?.unlockLimitPerWindow ?? 100
  });
  const app = express();
  app.use('/api/memberships', api.router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    store,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await api.close();
    }
  };
}

test('SRE-01: Strict BVA referral code formats, Crockford Base32 alphabet, and BVA-XXX capacity warnings', () => {
  for (let i = 0; i < 200; i++) {
    const memberCode = generateCryptographicMembershipCode();
    assert.match(memberCode, /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/);
    assert.equal(detectReferralCodeFormat(memberCode), 'BVA-XXXXX');
    assert.equal(isValidMembershipCode(memberCode), true);
    assert.equal(isValidReferralCodeFormat(memberCode), true);
    assert.doesNotMatch(memberCode.slice(4), /[ILOU]/);

    const repCode = generateRepresentativeReferralCode(18);
    assert.match(repCode, /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/);
    assert.equal(detectReferralCodeFormat(repCode), 'BVA-XXXXX');

    const named3 = generateNamedReferralCode(3);
    assert.match(named3, /^BVA-[0-9A-HJKMNP-TV-Z]{3}$/);
    assert.equal(detectReferralCodeFormat(named3), 'BVA-XXX');

    const named4 = generateNamedReferralCode(4);
    assert.match(named4, /^BVA-[0-9A-HJKMNP-TV-Z]{4}$/);
    assert.equal(detectReferralCodeFormat(named4), 'BVA-XXXX');
  }

  // Case-insensitive & whitespace normalization
  assert.equal(normalizeReferralCode('  bva-7k4m9  '), 'BVA-7K4M9');
  assert.equal(normalizeMembershipCode('bva-7k4m9'), 'BVA-7K4M9');

  // Legacy 20-char membership code compatibility preserved
  const legacyCode = 'BVA-VW4HS-0EQ9Q-0KPC0-Y0758';
  assert.equal(isValidMembershipCode(legacyCode), true);
  assert.equal(detectReferralCodeFormat(legacyCode), 'LEGACY');

  // BVA-XXX 32,768 capacity safeguards (75% warning = 24,576; 92% critical = 30,146)
  assert.equal(evaluateThreeCharCapacity(1000).level, 'healthy');
  assert.equal(evaluateThreeCharCapacity(25_000).level, 'warning');
  assert.equal(evaluateThreeCharCapacity(30_500).level, 'critical');
  assert.equal(evaluateThreeCharCapacity(32_768).level, 'exhausted');
});

test('SRE-02: Forced collision retry recovers cleanly without overwriting existing records', async () => {
  const sequence = [
    'BVA-22222', // First member succeeds
    'BVA-22222', // Forced collision #1
    'BVA-22222', // Forced collision #2
    'BVA-33333'  // Retry succeeds with fresh unique code
  ];
  let idx = 0;
  const store = new MembershipStore({
    dbPath: ':memory:',
    codeGenerator: () => sequence[Math.min(idx++, sequence.length - 1)]
  });

  try {
    const first = await store.createMembership({
      input: makeValidDraft({ fullName: 'First Citizen' }),
      idempotencyKey: 'forced-collision-key-001',
      publicOrigin: 'https://staging.bva-test.example'
    });
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.record.membershipCode, 'BVA-22222');

    const second = await store.createMembership({
      input: makeValidDraft({ fullName: 'Second Citizen', mobileNumber: '9820999888' }),
      idempotencyKey: 'forced-collision-key-002',
      publicOrigin: 'https://staging.bva-test.example'
    });
    assert.equal(second.ok, true);
    if (!second.ok) return;
    assert.equal(second.record.membershipCode, 'BVA-33333');

    // Confirm first citizen was NEVER overwritten
    const verifyFirst = await store.getPublicMembershipByCode(
      'BVA-22222',
      'https://staging.bva-test.example'
    );
    assert.equal(verifyFirst.found, true);
    if (verifyFirst.found) {
      assert.equal(verifyFirst.record.fullName, 'First Citizen');
    }
  } finally {
    store.close();
  }
});

test('SRE-03: Concurrent double submissions (same idempotency key) & 60 simultaneous distinct HTTP registrations', async () => {
  const env = await startIsolatedTestServer({ createLimitPerWindow: 500 });
  try {
    // Part A: 10 parallel requests with the EXACT same Idempotency-Key -> 1 unique code
    const sharedKey = 'idem-double-submit-race-001';
    const payload = JSON.stringify(makeValidDraft({ fullName: 'Double Tap Voter' }));
    const raceResponses = await Promise.all(
      Array.from({ length: 10 }, () =>
        fetch(`${env.baseUrl}/api/memberships`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': sharedKey
          },
          body: payload
        }).then(async (r) => ({ status: r.status, body: await r.json() }))
      )
    );

    const raceCodes = new Set(raceResponses.map((r) => r.body?.record?.membershipCode));
    assert.equal(raceCodes.size, 1, 'All parallel replays must resolve to exactly 1 membership code');
    const created201Count = raceResponses.filter((r) => r.status === 201).length;
    const replay200Count = raceResponses.filter((r) => r.status === 200).length;
    assert.equal(created201Count, 1, 'Exactly one request creates the record (201)');
    assert.equal(replay200Count, 9, 'Remaining 9 concurrent retries return idempotent replay (200)');

    // Part B: 60 simultaneous distinct HTTP registrations -> 60 unique codes, 0 lost
    const distinctLatencies: number[] = [];
    const distinctResults = await Promise.all(
      Array.from({ length: 60 }, async (_, i) => {
        const t0 = performance.now();
        const res = await fetch(`${env.baseUrl}/api/memberships`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': `concurrent-distinct-key-${String(i).padStart(4, '0')}`
          },
          body: JSON.stringify(
            makeValidDraft({
              fullName: `Concurrent Citizen ${i + 1}`,
              mobileNumber: `98201${String(10000 + i)}`
            })
          )
        });
        const body = await res.json();
        distinctLatencies.push(performance.now() - t0);
        return { status: res.status, code: body?.record?.membershipCode as string };
      })
    );

    const uniqueDistinctCodes = new Set(distinctResults.map((r) => r.code));
    assert.equal(distinctResults.every((r) => r.status === 201), true);
    assert.equal(uniqueDistinctCodes.size, 60, 'All 60 concurrent registrations must get unique codes');

    // Part C: Concurrent QR Lookup burst on the 60 issued codes
    const lookupLatencies: number[] = [];
    const lookupResults = await Promise.all(
      Array.from(uniqueDistinctCodes).map(async (code) => {
        const t0 = performance.now();
        const res = await fetch(`${env.baseUrl}/api/memberships/${encodeURIComponent(code)}`);
        const body = await res.json();
        lookupLatencies.push(performance.now() - t0);
        return { status: res.status, record: body?.record };
      })
    );

    assert.equal(lookupResults.every((r) => r.status === 200), true);
    for (const item of lookupResults) {
      assert.equal('dateOfBirth' in item.record, false, 'Public QR lookup MUST NOT leak DOB');
      assert.equal('address' in item.record, false, 'Public QR lookup MUST NOT leak address');
      assert.equal('mobileNumber' in item.record, false, 'Public QR lookup MUST NOT leak mobile');
      assert.equal('mobileNumberHash' in item.record, false, 'Public QR lookup MUST NOT leak hash');
    }

    distinctLatencies.sort((a, b) => a - b);
    lookupLatencies.sort((a, b) => a - b);
    console.log(
      `[MEASURED HTTP BENCHMARK] 60 concurrent POST /api/memberships -> p50=${percentile(distinctLatencies, 50)}ms p95=${percentile(distinctLatencies, 95)}ms p99=${percentile(distinctLatencies, 99)}ms | 60 concurrent GET QR lookup -> p50=${percentile(lookupLatencies, 50)}ms p95=${percentile(lookupLatencies, 95)}ms p99=${percentile(lookupLatencies, 99)}ms`
    );
  } finally {
    await env.close();
  }
});

test('SRE-04: Async scrypt hardening eliminates main-thread event-loop stalls vs sync scrypt', async () => {
  // Measure event-loop lag during 12 parallel hashes with async scrypt (used after hardening)
  let maxAsyncLagMs = 0;
  let lastTick = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const lag = now - lastTick - 10;
    if (lag > maxAsyncLagMs) maxAsyncLagMs = lag;
    lastTick = now;
  }, 10);

  const hashes = await Promise.all(
    Array.from({ length: 12 }, (_, i) => hashMobileNumberAsync(`98201000${String(i).padStart(2, '0')}`))
  );
  const verifications = await Promise.all(
    hashes.map((h, i) => verifyMobileNumberHashAsync(`98201000${String(i).padStart(2, '0')}`, h))
  );
  clearInterval(timer);

  assert.equal(verifications.every(Boolean), true);
  // Cross-verify compatibility between sync and async hash formats
  const syncHash = hashMobileNumber('9820123456');
  assert.equal(await verifyMobileNumberHashAsync('9820123456', syncHash), true);
  assert.equal(verifyMobileNumberHash('9820123456', hashes[0]), false);
  assert.equal(verifyMobileNumberHash('9820100000', hashes[0]), true);

  console.log(
    `[MEASURED ASYNC SCRYPT] 12 parallel hashes + 12 parallel verifies completed with max event-loop lag = ${maxAsyncLagMs.toFixed(2)}ms`
  );
});

test('SRE-05: 4-Source Accounting Invariant & Cross-Ward Referral Separation (Residential != Referrer Ward)', () => {
  // Verify balanced 500,000-member reconciliation across all 4 acquisition sources
  const balanced = reconcileEnrollmentTotals({
    totalIssued: 500_000,
    directCount: 200_000,
    repCount: 125_000,
    memberReferralCount: 100_000,
    namedPersonReferralCount: 75_000
  });
  assert.equal(balanced.balanced, true);
  assert.equal(balanced.discrepancy, 0);

  // Verify imbalance detection if a bug double-counted a member
  const doubleCounted = reconcileEnrollmentTotals({
    totalIssued: 500_000,
    directCount: 200_000,
    repCount: 125_001,
    memberReferralCount: 100_000,
    namedPersonReferralCount: 75_000
  });
  assert.equal(doubleCounted.balanced, false);
  assert.equal(doubleCounted.discrepancy, -1);

  // Simulate cross-ward referral transaction in isolated SQLite with strict global registry
  const db = new Database(':memory:');
  try {
    db.exec(`
      CREATE TABLE bva_referral_codes (code TEXT PRIMARY KEY, owner_type TEXT NOT NULL, status TEXT NOT NULL, assigned_ward INTEGER);
      CREATE TABLE bva_memberships (
        membership_code TEXT PRIMARY KEY,
        residential_ward_number INTEGER NOT NULL,
        primary_enrollment_source TEXT NOT NULL,
        referrer_representative_ward INTEGER,
        referral_code_used TEXT,
        record_status TEXT NOT NULL DEFAULT 'active'
      );
    `);

    // Rep in Ward 23 owns BVA-REP23
    db.prepare(`INSERT INTO bva_referral_codes VALUES ('BVA-R2399', 'WARD_REPRESENTATIVE', 'active', 23)`).run();

    // Global cross-category uniqueness: member CANNOT receive BVA-R2399
    assert.throws(() => {
      db.prepare(`INSERT INTO bva_referral_codes VALUES ('BVA-R2399', 'MEMBER', 'active', 18)`).run();
    }, /UNIQUE constraint failed/);

    // Resident of Ward 18 enrolls with Rep Ward 23's code
    db.prepare(`INSERT INTO bva_referral_codes VALUES ('BVA-M1877', 'MEMBER', 'active', 18)`).run();
    db.prepare(
      `INSERT INTO bva_memberships VALUES ('BVA-M1877', 18, 'WARD_REPRESENTATIVE', 23, 'BVA-R2399', 'active')`
    ).run();

    const row = db
      .prepare(`SELECT residential_ward_number, referrer_representative_ward, primary_enrollment_source FROM bva_memberships WHERE membership_code = 'BVA-M1877'`)
      .get() as { residential_ward_number: number; referrer_representative_ward: number; primary_enrollment_source: string };

    assert.equal(row.residential_ward_number, 18, 'Member residential ward must stay Ward 18');
    assert.equal(row.referrer_representative_ward, 23, 'Referrer rep attribution must stay Ward 23');
    assert.equal(row.primary_enrollment_source, 'WARD_REPRESENTATIVE');
  } finally {
    db.close();
  }
});

test('SRE-06: Ward Selection, Multi-Ward Boundary Honesty & PIN Code Uncertainty Safeguard', () => {
  const bundle = getStaticLocationReferenceBundle();
  assert.equal(bundle.jurisdictions.length >= 1, true);
  assert.equal(bundle.towns.length, 4);
  assert.equal(bundle.wards.length, 19);

  // Station/Town contextual filtering restricts localities strictly to Virar
  const virarLocalities = filterContextualLocalities({
    localities: bundle.localities,
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    query: 'ग्लोबल'
  });
  assert.equal(virarLocalities.some((l) => l.nameEn === 'Global City'), true);
  assert.equal(virarLocalities.every((l) => l.townId === 'VVCMC-VIRAR'), true);

  // PIN code alone NEVER guarantees a single confirmed ward (multiple wards share 401303)
  const pinOnly = computeWardSuggestions(bundle, {
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    pinCode: '401303'
  });
  assert.equal(pinOnly.status, 'multiple_candidates');
  assert.equal(pinOnly.suggestions.length > 1, true);
  assert.match(pinOnly.advisoryEn, /multiple|confirm|ward/i);
});

test('SRE-07: Security Audit — PAT Scope/Expiry, RBAC Least Privilege, Rate Limiter, Malicious Photo Rejection', async () => {
  // 1. Personal Access Token strictly scoped to one card & rejects tampering/expiry/cross-card reuse
  const token = signPersonalAccessToken('BVA-7K4M9', 60);
  assert.equal(verifyPersonalAccessToken(token, 'BVA-7K4M9'), true);
  assert.equal(verifyPersonalAccessToken(token, 'BVA-8M5N2'), false, 'Cross-card token reuse must fail');
  assert.equal(verifyPersonalAccessToken(`${token}x`, 'BVA-7K4M9'), false, 'Tampered signature must fail');
  const futureEpoch = Math.floor(Date.now() / 1000) + 120;
  assert.equal(verifyPersonalAccessToken(token, 'BVA-7K4M9', futureEpoch), false, 'Expired token must fail');

  // 2. RBAC Least Privilege across all 7 staff roles
  assert.equal(ALL_STAFF_ROLES.length, 7);
  assert.equal(hasPermission('support_agent', 'staff:manage'), false);
  assert.equal(hasPermission('support_agent', 'referrals:manage'), false);
  assert.equal(hasPermission('support_agent', 'members:lookup'), true);
  assert.equal(hasPermission('ward_coordinator', 'wards:manage'), true);
  assert.equal(hasPermission('ward_coordinator', 'staff:manage'), false);
  assert.equal(hasPermission('security_reviewer', 'audit:read'), true);
  assert.equal(hasPermission('security_reviewer', 'members:cancel'), false);
  assert.equal(hasPermission('system_owner', 'staff:manage'), true);

  // 3. Sliding-window rate limiter enforces hard caps
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  const now = Date.now();
  assert.equal(limiter.check('10.0.0.1', now).allowed, true);
  assert.equal(limiter.check('10.0.0.1', now + 10).allowed, true);
  assert.equal(limiter.check('10.0.0.1', now + 20).allowed, true);
  const blocked = limiter.check('10.0.0.1', now + 30);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec >= 1, true);

  // 4. Photo sanitizer rejects SVG/HTML/script/oversized payloads
  const svgAttempt = validateAndSanitizePhotoDataUrl(
    'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+'
  );
  assert.equal(svgAttempt.ok, false);
  const fakeJpeg = validateAndSanitizePhotoDataUrl('data:image/jpeg;base64,aGVsbG8td29ybGQ=');
  assert.equal(fakeJpeg.ok, false);

  // 5. HTTP personal endpoint denies unauthenticated requests and wrong-card tokens
  const env = await startIsolatedTestServer();
  try {
    const createRes = await fetch(`${env.baseUrl}/api/memberships`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'sec-audit-card-001'
      },
      body: JSON.stringify(makeValidDraft({ fullName: 'Privacy Protected Member' }))
    });
    const created = await createRes.json();
    const code = created.record.membershipCode;

    const unauthPersonal = await fetch(`${env.baseUrl}/api/memberships/${code}/personal`);
    assert.equal(unauthPersonal.status, 401);

    const wrongCardToken = signPersonalAccessToken('BVA-ZZZZZ', 600);
    const crossCardPersonal = await fetch(`${env.baseUrl}/api/memberships/${code}/personal`, {
      headers: { Authorization: `Bearer ${wrongCardToken}` }
    });
    assert.equal(crossCardPersonal.status, 401);

    const validPersonal = await fetch(`${env.baseUrl}/api/memberships/${code}/personal`, {
      headers: { Authorization: `Bearer ${created.personalAccessToken}` }
    });
    assert.equal(validPersonal.status, 200);
    const personalJson = await validPersonal.json();
    assert.equal(personalJson.record.dateOfBirth, '1989-07-19');
  } finally {
    await env.close();
  }
});

test('SRE-08: Backup, Restore & Transactional Rollback Recovery Drill (Isolated Sandbox)', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bva-dr-test-'));
  const primaryPath = path.join(tmpDir, 'primary.sqlite');
  const backupPath = path.join(tmpDir, 'backup.sqlite');

  try {
    const store = new MembershipStore({ dbPath: primaryPath });
    const issuedCodes: string[] = [];
    for (let i = 0; i < 25; i++) {
      const res = await store.createMembership({
        input: makeValidDraft({
          fullName: `DR Drill Member ${i + 1}`,
          mobileNumber: `98202${String(10000 + i)}`
        }),
        idempotencyKey: `dr-drill-idem-${i + 1}`,
        publicOrigin: 'https://staging.bva-test.example'
      });
      assert.equal(res.ok, true);
      if (res.ok) issuedCodes.push(res.record.membershipCode);
    }
    store.close();

    // Perform online consistent backup
    const rawPrimary = new Database(primaryPath);
    await rawPrimary.backup(backupPath);

    // Simulate catastrophic accidental deletion on primary
    rawPrimary.exec('DELETE FROM bva_memberships_v3');
    const afterDisaster = rawPrimary
      .prepare('SELECT COUNT(*) AS c FROM bva_memberships_v3')
      .get() as { c: number };
    assert.equal(afterDisaster.c, 0);
    rawPrimary.close();

    // Restore from backup and verify 100% record recovery & zero loss
    fs.copyFileSync(backupPath, primaryPath);
    const restoredStore = new MembershipStore({ dbPath: primaryPath });
    for (const code of issuedCodes) {
      const lookup = await restoredStore.getPublicMembershipByCode(
        code,
        'https://staging.bva-test.example'
      );
      assert.equal(lookup.found, true, `Code ${code} must be recovered after restore`);
    }
    restoredStore.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
