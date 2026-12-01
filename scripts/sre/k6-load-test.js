/**
 * BVA Membership System 5.0 — Enterprise k6 Staging Load Test Suite
 *
 * SAFETY GUARDRAILS:
 *   - NEVER run against production endpoints!
 *   - Requires BOTH BVA_STAGING_BASE_URL (must contain "staging" or "localhost")
 *     AND BVA_CONFIRM_STAGING=YES.
 *   - Hard execution time and VU caps built into every scenario.
 *
 * Scenarios Covered:
 *   1. normal_ramp       : Ramp 25 -> 100 -> 250 concurrent public users (locations + lookup + registration)
 *   2. event_spike       : High-concurrency enrollment event burst (arrival-rate)
 *   3. idempotency_race  : Simultaneous double submissions with identical Idempotency-Key
 *   4. qr_lookup_stress  : Sustained front-of-card QR lookup & verification load
 *
 * Example staging run:
 *   BVA_STAGING_BASE_URL="https://staging-bva-membership.example.run.app" \
 *   BVA_CONFIRM_STAGING="YES" \
 *   BVA_SAMPLE_CODES="BVA-7K4M9,BVA-9P2X4" \
 *   k6 run scripts/sre/k6-load-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BVA_STAGING_BASE_URL || '').replace(/\/+$/, '');
const CONFIRM = __ENV.BVA_CONFIRM_STAGING || '';
const SAMPLE_CODES = (__ENV.BVA_SAMPLE_CODES || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (!BASE_URL || CONFIRM !== 'YES') {
  throw new Error(
    'SAFETY ABORT: Set BVA_STAGING_BASE_URL and BVA_CONFIRM_STAGING=YES against an isolated staging environment.'
  );
}
if (
  !/staging|localhost|127\.0\.0\.1/i.test(BASE_URL) ||
  /prod|production/i.test(BASE_URL)
) {
  throw new Error(
    `SAFETY ABORT: Refusing to run k6 against non-staging URL "${BASE_URL}".`
  );
}

// 1x1 valid PNG data URL for synthetic load tests
const SYNTHETIC_PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const regLatency = new Trend('bva_registration_ms', true);
const qrLookupLatency = new Trend('bva_qr_lookup_ms', true);
const locationsLatency = new Trend('bva_locations_ms', true);
const idempotencyMatchRate = new Rate('bva_idempotency_exact_match');
const piiLeakCounter = new Counter('bva_public_pii_leaks');

export const options = {
  scenarios: {
    normal_ramp: {
      executor: 'ramping-vus',
      exec: 'publicEnrollmentFlow',
      startVUs: 5,
      stages: [
        { duration: '1m', target: 25 },
        { duration: '2m', target: 100 },
        { duration: '2m', target: 250 },
        { duration: '1m', target: 0 }
      ],
      gracefulRampDown: '15s'
    },
    event_spike: {
      executor: 'constant-arrival-rate',
      exec: 'publicEnrollmentFlow',
      startTime: '6m30s',
      rate: 40,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 100,
      maxVUs: 300
    },
    idempotency_race: {
      executor: 'per-vu-iterations',
      exec: 'idempotencyCollisionRace',
      startTime: '8m45s',
      vus: 10,
      iterations: 5,
      maxDuration: '1m'
    },
    qr_lookup_stress: {
      executor: 'constant-vus',
      exec: 'qrLookupStress',
      startTime: '0s',
      vus: 50,
      duration: '8m'
    }
  },
  thresholds: {
    http_req_failed: ['rate<0.005'],
    bva_registration_ms: ['p(95)<1000', 'p(99)<2000'],
    bva_qr_lookup_ms: ['p(95)<300', 'p(99)<600'],
    bva_locations_ms: ['p(95)<250'],
    bva_idempotency_exact_match: ['rate==1'],
    bva_public_pii_leaks: ['count==0']
  }
};

function buildRegistrationPayload(vu, iter) {
  const wardNums = [1, 3, 7, 8, 12, 18, 23, 24, 29];
  const wardNumber = wardNums[(vu + iter) % wardNums.length];
  const mobile = `9000${String((vu * 10000 + iter) % 1000000).padStart(6, '0')}`;
  return JSON.stringify({
    fullName: `Synthetic K6 Member ${vu}-${iter}`,
    mobileNumber: mobile,
    dateOfBirth: '1992-05-14',
    stationTown: 'VIRAR',
    locality: 'Global City',
    pinCode: '401303',
    address: `SYNTHETIC_TEST_ONLY Sector ${vu}, Flat ${iter}, Virar West`,
    cardLanguage: 'mr',
    photoDataUrl: SYNTHETIC_PHOTO,
    consentVoluntary: true,
    consentPublicCard: true,
    wardJurisdiction: 'VVCMC',
    residentialWardId: `VVCMC-W${String(wardNumber).padStart(2, '0')}`,
    residentialWardNumber: wardNumber
  });
}

export function publicEnrollmentFlow() {
  // 1. Load cached location directory
  const locRes = http.get(`${BASE_URL}/api/memberships/locations`);
  locationsLatency.add(locRes.timings.duration);
  check(locRes, { 'locations 200': (r) => r.status === 200 });

  // 2. Submit synthetic registration with unique idempotency key
  const idemKey = `k6-staging-${__VU}-${__ITER}-${Date.now()}`;
  const payload = buildRegistrationPayload(__VU, __ITER);
  const regRes = http.post(`${BASE_URL}/api/memberships`, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idemKey
    }
  });
  regLatency.add(regRes.timings.duration);

  const okReg = check(regRes, {
    'registration 201': (r) => r.status === 201,
    'has strict BVA-XXXXX code': (r) => {
      try {
        const body = r.json();
        return /^BVA-[0-9A-HJKMNP-TV-Z]{5}$/.test(body?.record?.membershipCode || '');
      } catch {
        return false;
      }
    }
  });

  // 3. Immediately verify front-of-card QR public lookup returns public fields ONLY
  if (okReg) {
    const code = regRes.json()?.record?.membershipCode;
    if (code) {
      const qrRes = http.get(`${BASE_URL}/api/memberships/${encodeURIComponent(code)}`);
      qrLookupLatency.add(qrRes.timings.duration);
      check(qrRes, {
        'qr lookup 200': (r) => r.status === 200,
        'qr code matches': (r) => r.json()?.record?.membershipCode === code
      });
      const rec = qrRes.json()?.record || {};
      if ('dateOfBirth' in rec || 'address' in rec || 'mobileNumber' in rec) {
        piiLeakCounter.add(1);
      }
    }
  }

  sleep(0.5);
}

export function idempotencyCollisionRace() {
  // Two requests sharing the exact same Idempotency-Key must return the exact same membershipCode
  const sharedKey = `k6-race-${__VU}-${__ITER}-${Math.floor(Date.now() / 1000)}`;
  const payload = buildRegistrationPayload(__VU + 5000, __ITER);
  const headers = {
    'Content-Type': 'application/json',
    'Idempotency-Key': sharedKey
  };

  const responses = http.batch([
    ['POST', `${BASE_URL}/api/memberships`, payload, { headers }],
    ['POST', `${BASE_URL}/api/memberships`, payload, { headers }]
  ]);

  const codeA = responses[0]?.json()?.record?.membershipCode;
  const codeB = responses[1]?.json()?.record?.membershipCode;
  const matched = Boolean(codeA && codeB && codeA === codeB);
  idempotencyMatchRate.add(matched);
}

export function qrLookupStress() {
  if (SAMPLE_CODES.length === 0) {
    const res = http.get(`${BASE_URL}/api/memberships/health`);
    check(res, { 'health 200': (r) => r.status === 200 });
    sleep(0.25);
    return;
  }
  const code = SAMPLE_CODES[(__VU + __ITER) % SAMPLE_CODES.length];
  const res = http.get(`${BASE_URL}/api/memberships/${encodeURIComponent(code)}`);
  qrLookupLatency.add(res.timings.duration);
  check(res, {
    'qr lookup 200': (r) => r.status === 200
  });
  const rec = res.json()?.record || {};
  if ('dateOfBirth' in rec || 'address' in rec || 'mobileNumber' in rec) {
    piiLeakCounter.add(1);
  }
  sleep(0.1);
}
