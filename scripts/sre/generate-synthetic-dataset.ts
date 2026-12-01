#!/usr/bin/env npx tsx
/**
 * BVA Membership System 5.0 — Deterministic Synthetic Scale Dataset Generator & Benchmark Harness
 *
 * Supports repeatable datasets of 100,000 / 250,000 / 500,000 / 750,000 / 1,000,000 synthetic records.
 *
 * SAFETY GUARDRAILS:
 *   - Every generated record is explicitly marked SYNTHETIC_TEST_ONLY.
 *   - NEVER runs against production or the shared cloud_sql_development_database.
 *   - Mode 1 (--target=sqlite-sandbox): Runs safely in an isolated temporary SQLite file with matching
 *     schema, constraints, global uniqueness registry, and B-tree/composite indexes, then runs real
 *     500k-scale query latency benchmarks and online backup/restore integrity checks.
 *   - Mode 2 (--target=postgres-staging): Requires BOTH BVA_ALLOW_STAGING_LOAD=true AND SQL_DB_NAME
 *     containing "staging" (and never "prod" or "cloud_sql_development_database").
 *
 * Usage:
 *   npx tsx scripts/sre/generate-synthetic-dataset.ts --target=sqlite-sandbox --count=500000 --out=/tmp/bva-sre-500k.sqlite --benchmark --dr-drill --cleanup
 *   BVA_ALLOW_STAGING_LOAD=true SQL_DB_NAME=bva_staging_500k npx tsx scripts/sre/generate-synthetic-dataset.ts --target=postgres-staging --count=500000
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import Database from 'better-sqlite3';
import { Pool } from 'pg';
import { CROCKFORD_ALPHABET } from '../../src/utils/membershipRules.ts';
import { getStaticLocationReferenceBundle } from '../../src/server/wardSeed.ts';

interface CliOptions {
  target: 'sqlite-sandbox' | 'postgres-staging';
  count: number;
  seed: number;
  outPath: string;
  runBenchmark: boolean;
  runDrDrill: boolean;
  cleanup: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const getFlag = (prefix: string): string | undefined => {
    const found = argv.find((a) => a.startsWith(`${prefix}=`));
    return found ? found.slice(prefix.length + 1) : undefined;
  };
  const targetRaw = getFlag('--target') || 'sqlite-sandbox';
  const target =
    targetRaw === 'postgres-staging' ? 'postgres-staging' : 'sqlite-sandbox';
  const count = Math.max(1000, Math.min(1_000_000, Number(getFlag('--count') || 500_000)));
  const seed = Number(getFlag('--seed') || 20260501);
  const outPath = getFlag('--out') || '/tmp/bva-sre-500k.sqlite';

  return {
    target,
    count,
    seed,
    outPath,
    runBenchmark: argv.includes('--benchmark'),
    runDrDrill: argv.includes('--dr-drill'),
    cleanup: argv.includes('--cleanup')
  };
}

/** Deterministic PRNG (Mulberry32) so every run produces identical codes and distributions. */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates a deterministic Crockford Base32 suffix of length N from the PRNG. */
function nextCrockfordCode(rng: () => number, length: 3 | 4 | 5): string {
  let out = 'BVA-';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(rng() * 32) & 31;
    out += CROCKFORD_ALPHABET[idx];
  }
  return out;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(3));
}

function assertStagingPostgresSafety(): void {
  const allow = process.env.BVA_ALLOW_STAGING_LOAD === 'true';
  const dbName = (process.env.SQL_DB_NAME || '').trim().toLowerCase();
  const host = (process.env.SQL_HOST || '').trim();

  if (!allow) {
    throw new Error(
      'SAFETY ABORT: Refusing to load PostgreSQL because BVA_ALLOW_STAGING_LOAD is not "true".'
    );
  }
  if (!host || !dbName) {
    throw new Error('SAFETY ABORT: SQL_HOST and SQL_DB_NAME must be configured for staging.');
  }
  if (
    dbName === 'cloud_sql_development_database' ||
    dbName === 'postgres' ||
    dbName.includes('prod') ||
    !dbName.includes('staging')
  ) {
    throw new Error(
      `SAFETY ABORT: Database "${dbName}" is not an isolated staging database (name must contain "staging" and never be production or cloud_sql_development_database).`
    );
  }
}

function initializeSqliteSandboxSchema(db: Database.Database): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -131072;

    CREATE TABLE bva_wards (
      ward_id TEXT PRIMARY KEY,
      jurisdiction TEXT NOT NULL,
      ward_number INTEGER NOT NULL UNIQUE,
      ward_name_en TEXT NOT NULL
    );

    CREATE TABLE bva_representatives (
      rep_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      assigned_ward_id TEXT NOT NULL,
      assigned_ward_number INTEGER NOT NULL,
      referral_code TEXT NOT NULL UNIQUE,
      referral_code_status TEXT NOT NULL
    );

    CREATE TABLE bva_named_referral_owners (
      named_owner_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      role_category TEXT NOT NULL,
      assigned_ward_number INTEGER,
      active_referral_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL,
      internal_notes TEXT NOT NULL
    );

    CREATE TABLE bva_referral_codes (
      code TEXT PRIMARY KEY,
      code_format TEXT NOT NULL,
      owner_type TEXT NOT NULL,
      owner_ref_id TEXT NOT NULL,
      owner_display_name TEXT NOT NULL,
      assigned_ward_number INTEGER,
      status TEXT NOT NULL,
      valid_from TEXT NOT NULL,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE bva_memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      membership_code TEXT NOT NULL UNIQUE,
      idempotency_key TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      mobile_number_hash TEXT NOT NULL,
      mobile_last4 TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      station_town TEXT NOT NULL,
      locality TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      address TEXT NOT NULL,
      card_language TEXT NOT NULL,
      photo_object_key TEXT NOT NULL,
      record_status TEXT NOT NULL,
      residential_ward_id TEXT NOT NULL,
      residential_ward_number INTEGER NOT NULL,
      ward_jurisdiction TEXT NOT NULL,
      ward_verification_status TEXT NOT NULL,
      primary_enrollment_source TEXT NOT NULL,
      referrer_member_code TEXT,
      referrer_representative_id TEXT,
      referrer_representative_ward INTEGER,
      referrer_named_owner_id TEXT,
      referral_code_used TEXT,
      qr_token_version INTEGER NOT NULL DEFAULT 1,
      qr_status TEXT NOT NULL DEFAULT 'active',
      issued_at TEXT NOT NULL
    );

    CREATE TABLE bva_referral_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      new_membership_code TEXT NOT NULL UNIQUE,
      referral_type TEXT NOT NULL,
      referral_code_used TEXT NOT NULL,
      referring_member_code TEXT,
      referring_rep_id TEXT,
      referring_rep_ward_number INTEGER,
      referring_named_owner_id TEXT,
      attribution_status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE bva_ward_corrections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      membership_code TEXT NOT NULL,
      previous_ward_number INTEGER NOT NULL,
      new_ward_number INTEGER NOT NULL,
      reason TEXT NOT NULL,
      corrected_at TEXT NOT NULL
    );
  `);
}

function createSqliteSandboxIndexes(db: Database.Database): void {
  db.exec(`
    CREATE INDEX idx_bva_ref_codes_owner_created ON bva_referral_codes(owner_type, created_at);
    CREATE INDEX idx_bva_ref_codes_status_created ON bva_referral_codes(status, created_at);
    CREATE INDEX idx_bva_ref_codes_format ON bva_referral_codes(code_format);
    CREATE INDEX idx_bva_memberships_mobile_last4_status ON bva_memberships(mobile_last4, record_status, issued_at);
    CREATE INDEX idx_bva_memberships_status_ward_source ON bva_memberships(record_status, residential_ward_number, primary_enrollment_source);
    CREATE INDEX idx_bva_memberships_issued_status ON bva_memberships(issued_at, record_status);
    CREATE INDEX idx_bva_memberships_ref_rep ON bva_memberships(referrer_representative_id);
    CREATE INDEX idx_bva_memberships_ref_member ON bva_memberships(referrer_member_code);
    CREATE INDEX idx_bva_memberships_ref_named ON bva_memberships(referrer_named_owner_id);
    CREATE INDEX idx_bva_ref_code_used ON bva_referral_records(referral_code_used, attribution_status);
  `);
}

async function runSqliteSandbox(opts: CliOptions) {
  if (fs.existsSync(opts.outPath)) {
    fs.unlinkSync(opts.outPath);
  }
  fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });

  const db = new Database(opts.outPath);
  const rng = createSeededRng(opts.seed);
  const bundle = getStaticLocationReferenceBundle();
  const wards = bundle.wards;
  const localities = bundle.localities;

  const t0 = performance.now();
  initializeSqliteSandboxSchema(db);

  // Seed wards
  const insWard = db.prepare(
    `INSERT INTO bva_wards (ward_id, jurisdiction, ward_number, ward_name_en) VALUES (?, ?, ?, ?)`
  );
  const insertWardsTx = db.transaction(() => {
    for (const w of wards) {
      insWard.run(w.wardId, w.jurisdiction, w.wardNumber, w.wardNameEn);
    }
  });
  insertWardsTx();

  const usedCodes = new Set<string>();
  let generatedCollisions = 0;

  const allocateUniqueCode = (len: 3 | 4 | 5): string => {
    while (true) {
      const code = nextCrockfordCode(rng, len);
      if (!usedCodes.has(code)) {
        usedCodes.add(code);
        return code;
      }
      generatedCollisions += 1;
    }
  };

  // Seed 60 synthetic Nagarsevaks / Ward Representatives (BVA-XXXXX)
  const reps: Array<{ repId: string; code: string; wardId: string; wardNumber: number; status: string }> = [];
  const insRep = db.prepare(
    `INSERT INTO bva_representatives (rep_id, full_name, assigned_ward_id, assigned_ward_number, referral_code, referral_code_status)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insReg = db.prepare(
    `INSERT INTO bva_referral_codes (code, code_format, owner_type, owner_ref_id, owner_display_name, assigned_ward_number, status, valid_from, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // Seed 400 synthetic Admin Named Individuals (150 BVA-XXX + 250 BVA-XXXX)
  const namedOwners: Array<{ ownerId: string; code: string; format: string; wardNumber: number; status: string }> = [];
  const insNamed = db.prepare(
    `INSERT INTO bva_named_referral_owners (named_owner_id, full_name, role_category, assigned_ward_number, active_referral_code, status, internal_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const seedReferrersTx = db.transaction(() => {
    for (let i = 0; i < 60; i++) {
      const w = wards[i % wards.length];
      const repId = `SYNTH-REP-${String(i + 1).padStart(4, '0')}`;
      const code = allocateUniqueCode(5);
      const status = i < 54 ? 'active' : i < 57 ? 'suspended' : 'expired';
      insRep.run(repId, `Synthetic Ward Rep ${i + 1}`, w.wardId, w.wardNumber, code, status);
      insReg.run(
        code,
        'BVA-XXXXX',
        'WARD_REPRESENTATIVE',
        repId,
        `Synthetic Ward Rep ${i + 1}`,
        w.wardNumber,
        status,
        '2026-01-17',
        status === 'expired' ? '2026-02-01' : null,
        '2026-01-17T08:00:00.000Z'
      );
      reps.push({ repId, code, wardId: w.wardId, wardNumber: w.wardNumber, status });
    }

    for (let i = 0; i < 400; i++) {
      const w = wards[i % wards.length];
      const len: 3 | 4 = i < 150 ? 3 : 4;
      const format = len === 3 ? 'BVA-XXX' : 'BVA-XXXX';
      const ownerId = `SYNTH-NRO-${String(i + 1).padStart(4, '0')}`;
      const code = allocateUniqueCode(len);
      const status = i < 360 ? 'active' : i < 380 ? 'suspended' : 'expired';
      insNamed.run(
        ownerId,
        `Synthetic Coordinator ${i + 1}`,
        i % 2 === 0 ? 'Volunteer' : 'Registration Coordinator',
        w.wardNumber,
        code,
        status,
        'SYNTHETIC_TEST_ONLY'
      );
      insReg.run(
        code,
        format,
        'NAMED_PERSON',
        ownerId,
        `Synthetic Coordinator ${i + 1}`,
        w.wardNumber,
        status,
        '2026-01-20',
        status === 'expired' ? '2026-02-15' : null,
        '2026-01-20T09:00:00.000Z'
      );
      namedOwners.push({ ownerId, code, format, wardNumber: w.wardNumber, status });
    }
  });
  seedReferrersTx();

  const activeReps = reps.filter((r) => r.status === 'active');
  const activeNamed = namedOwners.filter((n) => n.status === 'active');
  const activeMemberReferrers: string[] = [];

  const insMember = db.prepare(`
    INSERT INTO bva_memberships (
      membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4,
      date_of_birth, station_town, locality, pin_code, address, card_language,
      photo_object_key, record_status, residential_ward_id, residential_ward_number,
      ward_jurisdiction, ward_verification_status, primary_enrollment_source,
      referrer_member_code, referrer_representative_id, referrer_representative_ward,
      referrer_named_owner_id, referral_code_used, qr_token_version, qr_status, issued_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VVCMC', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const insRefRecord = db.prepare(`
    INSERT INTO bva_referral_records (
      new_membership_code, referral_type, referral_code_used,
      referring_member_code, referring_rep_id, referring_rep_ward_number,
      referring_named_owner_id, attribution_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insWardCorr = db.prepare(`
    INSERT INTO bva_ward_corrections (membership_code, previous_ward_number, new_ward_number, reason, corrected_at)
    VALUES (?, ?, ?, 'SYNTHETIC_TEST_ONLY boundary audit correction', ?)
  `);

  const townsById = new Map(bundle.towns.map((t) => [t.townId, t.cardDisplayLabel]));
  const sampleCodesForLookup: string[] = [];
  const sampleRevokedCodes: string[] = [];
  let crossWardReferralsCount = 0;

  const baseEpoch = Date.parse('2026-01-18T00:00:00.000Z');
  const batchSize = 10_000;
  const insertBatch = db.transaction((startIdx: number, endIdx: number) => {
    for (let i = startIdx; i < endIdx; i++) {
      const code = allocateUniqueCode(5);
      const ward = wards[i % wards.length];
      const loc = localities[i % localities.length];
      const stationTown = townsById.get(loc.townId) || 'VIRAR';
      const issuedIso = new Date(baseEpoch + i * 25_000).toISOString();

      // Status distribution: 97% active, 2% cancelled, 1% revoked
      const statusRoll = rng();
      const recordStatus = statusRoll < 0.97 ? 'active' : statusRoll < 0.99 ? 'cancelled' : 'revoked';
      const qrStatus = recordStatus === 'revoked' ? 'revoked' : 'active';
      const wardVerif = i % 20 === 0 ? 'confirmed_by_applicant' : 'verified';

      // Channel distribution: 40% DIRECT, 25% WARD_REPRESENTATIVE, 20% MEMBER_REFERRAL, 15% NAMED_PERSON_REFERRAL
      const chRoll = rng();
      let source = 'DIRECT';
      let refMemberCode: string | null = null;
      let refRepId: string | null = null;
      let refRepWard: number | null = null;
      let refNamedId: string | null = null;
      let refCodeUsed: string | null = null;

      if (chRoll < 0.40) {
        source = 'DIRECT';
      } else if (chRoll < 0.65) {
        source = 'WARD_REPRESENTATIVE';
        const rep = activeReps[Math.floor(rng() * activeReps.length)];
        refRepId = rep.repId;
        refRepWard = rep.wardNumber;
        refCodeUsed = rep.code;
        if (rep.wardNumber !== ward.wardNumber) {
          crossWardReferralsCount += 1;
        }
      } else if (chRoll < 0.85 && activeMemberReferrers.length > 0) {
        source = 'MEMBER_REFERRAL';
        const chosenMember = activeMemberReferrers[Math.floor(rng() * activeMemberReferrers.length)];
        refMemberCode = chosenMember;
        refCodeUsed = chosenMember;
      } else {
        source = 'NAMED_PERSON_REFERRAL';
        const named = activeNamed[Math.floor(rng() * activeNamed.length)];
        refNamedId = named.ownerId;
        refCodeUsed = named.code;
      }

      const mobileLast4 = String(1000 + (i % 9000));
      const mobileHash = `v1:synth_${mobileLast4}:${crypto.createHash('sha256').update(`synth:${i}`).digest('hex')}`;
      const lang = i % 3 === 0 ? 'mr' : i % 3 === 1 ? 'en' : 'hi';
      const photoKey = `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;

      insReg.run(
        code,
        'BVA-XXXXX',
        'MEMBER',
        code,
        `Synthetic Member ${i + 1}`,
        ward.wardNumber,
        recordStatus === 'active' ? 'active' : 'suspended',
        issuedIso.slice(0, 10),
        null,
        issuedIso
      );

      insMember.run(
        code,
        `SYNTH_IDEM_${opts.seed}_${i + 1}`,
        `Synthetic Member ${i + 1}`,
        mobileHash,
        mobileLast4,
        `19${65 + (i % 40)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`,
        stationTown,
        loc.nameEn,
        loc.pinCodes[0] || '401303',
        `SYNTHETIC_TEST_ONLY Flat ${100 + (i % 900)}, ${loc.nameEn}`,
        lang,
        photoKey,
        recordStatus,
        ward.wardId,
        ward.wardNumber,
        wardVerif,
        source,
        refMemberCode,
        refRepId,
        refRepWard,
        refNamedId,
        refCodeUsed,
        qrStatus,
        issuedIso
      );

      if (source !== 'DIRECT' && refCodeUsed) {
        insRefRecord.run(
          code,
          source,
          refCodeUsed,
          refMemberCode,
          refRepId,
          refRepWard,
          refNamedId,
          recordStatus === 'active' ? 'active' : 'voided',
          issuedIso
        );
      }

      if (recordStatus === 'active' && activeMemberReferrers.length < 2500) {
        activeMemberReferrers.push(code);
      }
      if (recordStatus === 'active' && sampleCodesForLookup.length < 1000 && i % Math.max(1, Math.floor(opts.count / 1000)) === 0) {
        sampleCodesForLookup.push(code);
      }
      if (qrStatus === 'revoked' && sampleRevokedCodes.length < 50) {
        sampleRevokedCodes.push(code);
      }

      // Simulate ~0.2% ward corrections with audit trail
      if (i > 0 && i % 500 === 0) {
        const prevWard = wards[(i + 1) % wards.length];
        insWardCorr.run(code, prevWard.wardNumber, ward.wardNumber, issuedIso);
      }
    }
  });

  for (let start = 0; start < opts.count; start += batchSize) {
    insertBatch(start, Math.min(opts.count, start + batchSize));
  }

  const tAfterInsert = performance.now();
  createSqliteSandboxIndexes(db);
  const tAfterIndex = performance.now();

  // Integrity & Reconciliation Verification
  const integrityRow = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        COUNT(DISTINCT membership_code) AS distinct_codes,
        SUM(CASE WHEN primary_enrollment_source = 'DIRECT' THEN 1 ELSE 0 END) AS direct_cnt,
        SUM(CASE WHEN primary_enrollment_source = 'WARD_REPRESENTATIVE' THEN 1 ELSE 0 END) AS rep_cnt,
        SUM(CASE WHEN primary_enrollment_source = 'MEMBER_REFERRAL' THEN 1 ELSE 0 END) AS mem_cnt,
        SUM(CASE WHEN primary_enrollment_source = 'NAMED_PERSON_REFERRAL' THEN 1 ELSE 0 END) AS named_cnt,
        SUM(CASE WHEN record_status = 'active' THEN 1 ELSE 0 END) AS active_cnt,
        SUM(CASE WHEN qr_status = 'revoked' THEN 1 ELSE 0 END) AS revoked_cnt
       FROM bva_memberships`
    )
    .get() as Record<string, number>;

  const globalRegRow = db
    .prepare(
      `SELECT COUNT(*) AS total_reg, COUNT(DISTINCT code) AS distinct_reg FROM bva_referral_codes`
    )
    .get() as Record<string, number>;

  const orphanRefRow = db
    .prepare(
      `SELECT COUNT(*) AS orphans
       FROM bva_referral_records rr
       LEFT JOIN bva_memberships m ON m.membership_code = rr.new_membership_code
       WHERE m.membership_code IS NULL`
    )
    .get() as { orphans: number };

  const sourceSum =
    integrityRow.direct_cnt +
    integrityRow.rep_cnt +
    integrityRow.mem_cnt +
    integrityRow.named_cnt;
  const reconciliationBalanced = sourceSum === integrityRow.total;

  const fileSizeMb = Number((fs.statSync(opts.outPath).size / (1024 * 1024)).toFixed(2));

  let benchmarkResults: Record<string, unknown> | null = null;
  if (opts.runBenchmark) {
    // 1. 1,000 indexed QR / Membership code lookups
    const lookupStmt = db.prepare(
      `SELECT membership_code, full_name, station_town, locality, residential_ward_number, record_status, qr_status
       FROM bva_memberships WHERE membership_code = ? LIMIT 1`
    );
    const lookupLatencies: number[] = [];
    for (const code of sampleCodesForLookup) {
      const s = performance.now();
      const row = lookupStmt.get(code) as { membership_code: string } | undefined;
      lookupLatencies.push(performance.now() - s);
      if (!row || row.membership_code !== code) {
        throw new Error(`Lookup mismatch for ${code}`);
      }
    }
    lookupLatencies.sort((a, b) => a - b);

    // 2. 200 mobile_last4 duplicate candidate checks (using composite index!)
    const dupCheckStmt = db.prepare(
      `SELECT membership_code, mobile_number_hash
       FROM bva_memberships
       WHERE mobile_last4 = ? AND record_status = 'active'
       ORDER BY issued_at DESC
       LIMIT 12`
    );
    const dupLatencies: number[] = [];
    for (let i = 0; i < 200; i++) {
      const last4 = String(1000 + ((i * 37) % 9000));
      const s = performance.now();
      dupCheckStmt.all(last4);
      dupLatencies.push(performance.now() - s);
    }
    dupLatencies.sort((a, b) => a - b);

    // 3. 50 Referral Registry pagination queries (owner_type + created_at DESC)
    const regPageStmt = db.prepare(
      `SELECT code, owner_type, status, created_at
       FROM bva_referral_codes
       WHERE owner_type = 'MEMBER'
       ORDER BY created_at DESC
       LIMIT 25 OFFSET ?`
    );
    const regPageLatencies: number[] = [];
    for (let p = 0; p < 50; p++) {
      const s = performance.now();
      regPageStmt.all(p * 25);
      regPageLatencies.push(performance.now() - s);
    }
    regPageLatencies.sort((a, b) => a - b);

    // 4. Single-pass Overview aggregate query across all 500k rows
    const overviewStart = performance.now();
    db.prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN record_status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN primary_enrollment_source = 'DIRECT' THEN 1 ELSE 0 END) AS direct_c,
        SUM(CASE WHEN primary_enrollment_source = 'WARD_REPRESENTATIVE' THEN 1 ELSE 0 END) AS rep_c,
        SUM(CASE WHEN primary_enrollment_source = 'MEMBER_REFERRAL' THEN 1 ELSE 0 END) AS mem_c,
        SUM(CASE WHEN primary_enrollment_source = 'NAMED_PERSON_REFERRAL' THEN 1 ELSE 0 END) AS named_c
       FROM bva_memberships`
    ).get();
    const overviewSinglePassMs = Number((performance.now() - overviewStart).toFixed(2));

    // 5. Ward breakdown aggregate query (using composite index!)
    const wardStart = performance.now();
    const wardBreakdown = db
      .prepare(
        `SELECT residential_ward_number, primary_enrollment_source, COUNT(*) AS cnt
         FROM bva_memberships
         WHERE record_status = 'active'
         GROUP BY residential_ward_number, primary_enrollment_source`
      )
      .all();
    const wardBreakdownMs = Number((performance.now() - wardStart).toFixed(2));

    // 6. Query plan verification
    const explainLookup = db
      .prepare(`EXPLAIN QUERY PLAN SELECT membership_code FROM bva_memberships WHERE membership_code = ?`)
      .all(sampleCodesForLookup[0]);
    const explainMobileLast4 = db
      .prepare(
        `EXPLAIN QUERY PLAN SELECT membership_code FROM bva_memberships WHERE mobile_last4 = '1234' AND record_status = 'active' ORDER BY issued_at DESC LIMIT 12`
      )
      .all();

    benchmarkResults = {
      lookup1000SamplesMs: {
        p50: percentile(lookupLatencies, 50),
        p95: percentile(lookupLatencies, 95),
        p99: percentile(lookupLatencies, 99),
        max: percentile(lookupLatencies, 100)
      },
      duplicateMobileLast4Check200SamplesMs: {
        p50: percentile(dupLatencies, 50),
        p95: percentile(dupLatencies, 95),
        p99: percentile(dupLatencies, 99)
      },
      referralRegistryPagination50PagesMs: {
        p50: percentile(regPageLatencies, 50),
        p95: percentile(regPageLatencies, 95),
        p99: percentile(regPageLatencies, 99)
      },
      overviewSinglePassAggregateMs: overviewSinglePassMs,
      wardSourceGroupByMs: wardBreakdownMs,
      wardGroupRowsReturned: wardBreakdown.length,
      queryPlans: {
        membershipLookup: explainLookup,
        duplicateMobileLast4: explainMobileLast4
      }
    };
  }

  let drDrillResults: Record<string, unknown> | null = null;
  if (opts.runDrDrill) {
    const backupPath = `${opts.outPath}.backup`;
    if (fs.existsSync(backupPath)) fs.unlinkSync(backupPath);

    const backupStart = performance.now();
    await db.backup(backupPath);
    const backupDurationMs = Number((performance.now() - backupStart).toFixed(1));

    const restoreStart = performance.now();
    const restoredDb = new Database(backupPath, { readonly: true });
    const restoredStats = restoredDb
      .prepare(
        `SELECT COUNT(*) AS total, COUNT(DISTINCT membership_code) AS distinct_codes FROM bva_memberships`
      )
      .get() as { total: number; distinct_codes: number };
    const restoredRegStats = restoredDb
      .prepare(`SELECT COUNT(*) AS total_reg FROM bva_referral_codes`)
      .get() as { total_reg: number };
    restoredDb.close();
    const restoreVerifyDurationMs = Number((performance.now() - restoreStart).toFixed(1));

    const zeroDataLoss =
      restoredStats.total === integrityRow.total &&
      restoredStats.distinct_codes === integrityRow.distinct_codes &&
      restoredRegStats.total_reg === globalRegRow.total_reg;

    if (fs.existsSync(backupPath)) fs.unlinkSync(backupPath);

    drDrillResults = {
      backupDurationMs,
      restoreVerifyDurationMs,
      restoredMembershipRows: restoredStats.total,
      restoredRegistryRows: restoredRegStats.total_reg,
      zeroDataLoss
    };
  }

  db.close();

  if (opts.cleanup) {
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${opts.outPath}${suffix}`;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }

  const summary = {
    mode: 'sqlite-sandbox-isolated',
    seed: opts.seed,
    requestedCount: opts.count,
    insertDurationSec: Number(((tAfterInsert - t0) / 1000).toFixed(2)),
    indexBuildDurationSec: Number(((tAfterIndex - tAfterInsert) / 1000).toFixed(2)),
    throughputRowsPerSec: Math.round(opts.count / ((tAfterInsert - t0) / 1000)),
    databaseFileSizeMb: fileSizeMb,
    naturalPrngCollisionsAvoided: generatedCollisions,
    crossWardReferralsGenerated: crossWardReferralsCount,
    integrity: {
      totalMemberships: integrityRow.total,
      distinctMembershipCodes: integrityRow.distinct_codes,
      duplicateMembershipCodes: integrityRow.total - integrityRow.distinct_codes,
      totalGlobalRegistryCodes: globalRegRow.total_reg,
      distinctGlobalRegistryCodes: globalRegRow.distinct_reg,
      directCount: integrityRow.direct_cnt,
      repCount: integrityRow.rep_cnt,
      memberReferralCount: integrityRow.mem_cnt,
      namedPersonReferralCount: integrityRow.named_cnt,
      activeCount: integrityRow.active_cnt,
      revokedQrCount: integrityRow.revoked_cnt,
      reconciliationBalanced,
      orphanReferralRecords: orphanRefRow.orphans
    },
    benchmarks: benchmarkResults,
    drDrill: drDrillResults,
    cleanedUp: opts.cleanup
  };

  console.log(JSON.stringify(summary, null, 2));
}

async function runPostgresStaging(opts: CliOptions) {
  assertStagingPostgresSafety();
  const pool = new Pool({
    host: process.env.SQL_HOST,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    max: 10
  });

  const client = await pool.connect();
  try {
    const rng = createSeededRng(opts.seed);
    const bundle = getStaticLocationReferenceBundle();
    const wards = bundle.wards;
    const localities = bundle.localities;
    const townsById = new Map(bundle.towns.map((t) => [t.townId, t.cardDisplayLabel]));

    const usedCodes = new Set<string>();
    const allocateUniqueCode = (len: 3 | 4 | 5): string => {
      while (true) {
        const code = nextCrockfordCode(rng, len);
        if (!usedCodes.has(code)) {
          usedCodes.add(code);
          return code;
        }
      }
    };

    const placeholderPhotoKey = '00000000-0000-4000-8000-000000000001';
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    await client.query(
      `INSERT INTO bva_member_photos (object_key, mime_type, byte_size, sha256, data_base64)
       VALUES ($1, 'image/png', 68, 'synthetic_placeholder_sha256', $2)
       ON CONFLICT (object_key) DO NOTHING`,
      [placeholderPhotoKey, tinyPngBase64]
    );

    const startMs = performance.now();
    const batchSize = 2000;
    for (let offset = 0; offset < opts.count; offset += batchSize) {
      const end = Math.min(opts.count, offset + batchSize);
      const regValues: unknown[] = [];
      const regPlaceholders: string[] = [];
      const memValues: unknown[] = [];
      const memPlaceholders: string[] = [];

      let rIdx = 1;
      let mIdx = 1;
      for (let i = offset; i < end; i++) {
        const code = allocateUniqueCode(5);
        const ward = wards[i % wards.length];
        const loc = localities[i % localities.length];
        const stationTown = townsById.get(loc.townId) || 'VIRAR';
        const mobileLast4 = String(1000 + (i % 9000));
        const mobileHash = `v1:synth_${mobileLast4}:${crypto.createHash('sha256').update(`pg_synth:${i}`).digest('hex')}`;

        regPlaceholders.push(
          `($${rIdx++}, 'BVA-XXXXX', 'MEMBER', $${rIdx++}, $${rIdx++}, 'VVCMC', $${rIdx++}, $${rIdx++}, 'active', '2026-01-18')`
        );
        regValues.push(code, code, `Synthetic Staging Member ${i + 1}`, ward.wardId, ward.wardNumber);

        memPlaceholders.push(
          `($${mIdx++}, $${mIdx++}, $${mIdx++}, $${mIdx++}, $${mIdx++}, '1990-01-01', $${mIdx++}, $${mIdx++}, $${mIdx++}, 'SYNTHETIC_TEST_ONLY', 'mr', $${mIdx++}, 'active', true, true, $${mIdx++}, $${mIdx++}, 'VVCMC', 'VVCMC-2026-v1', 'verified', 'DIRECT')`
        );
        memValues.push(
          code,
          `SYNTH_PG_${opts.seed}_${i + 1}`,
          `Synthetic Staging Member ${i + 1}`,
          mobileHash,
          mobileLast4,
          stationTown,
          loc.nameEn,
          loc.pinCodes[0] || '401303',
          placeholderPhotoKey,
          ward.wardId,
          ward.wardNumber
        );
      }

      await client.query('BEGIN');
      await client.query(
        `INSERT INTO bva_referral_codes
          (code, code_format, owner_type, owner_ref_id, owner_display_name, jurisdiction_id, assigned_ward_id, assigned_ward_number, status, valid_from)
         VALUES ${regPlaceholders.join(',')}
         ON CONFLICT (code) DO NOTHING`,
        regValues
      );
      await client.query(
        `INSERT INTO bva_memberships
          (membership_code, idempotency_key, full_name, mobile_number_hash, mobile_last4, date_of_birth, station_town, locality, pin_code, address, card_language, photo_object_key, record_status, consent_voluntary, consent_public_card, residential_ward_id, residential_ward_number, ward_jurisdiction, ward_boundary_version, ward_verification_status, primary_enrollment_source)
         VALUES ${memPlaceholders.join(',')}
         ON CONFLICT (membership_code) DO NOTHING`,
        memValues
      );
      await client.query('COMMIT');
    }

    const elapsedSec = Number(((performance.now() - startMs) / 1000).toFixed(2));
    console.log(
      JSON.stringify(
        {
          mode: 'postgres-staging',
          database: process.env.SQL_DB_NAME,
          insertedCount: opts.count,
          elapsedSec,
          rowsPerSec: Math.round(opts.count / Math.max(0.01, elapsedSec))
        },
        null,
        2
      )
    );
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.target === 'postgres-staging') {
    await runPostgresStaging(opts);
  } else {
    await runSqliteSandbox(opts);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
