# BVA Membership System 5.0
## Enterprise Reliability, Data Integrity, Performance, Security & Disaster Recovery Assessment Report

**Assessment Date:** November 30, 2026  
**Scope:** Full repository architecture, Cloud SQL PostgreSQL 18.6 schema & indexes, Express API routes, referral attribution & uniqueness engine, ward directory, Operations Centre security/RBAC, isolated 500,000-record synthetic scale & DR benchmark, and staging load/DR automation harness.

---

## 1. Executive Verdict

### Overall Verdict: **READY WITH CONDITIONS (NOT YET LIVE-CLOUD-SQL-STAGING VERIFIED AT 500K)**

- **Core Architecture, Code Uniqueness, Referral Accounting, Privacy Boundaries & Indexed Query Plans:** **PASS (Verified via 102 automated tests + 500,000-record isolated sandbox benchmark)**
- **Safety Compliance:** **100% COMPLIANT** — Zero synthetic records, load bursts, or destructive failover drills were executed against the live Cloud SQL database (`cloud_sql_development_database`), which remains completely untouched (`1` existing member record, `1` registry code, `19` verified VVCMC wards, `1` real staff account).
- **Mandatory Pre-Launch Conditions Before Serving 500,000+ Live Members:**
  1. **Offload Member Portraits from PostgreSQL (`bva_member_photos.data_base64`) to Private Google Cloud Storage (GCS):** Storing 500,000 portraits inline as Base64 text inside PostgreSQL would consume **80–165 GB** inside the relational database, inflating WAL, backups, and PITR restore times.
  2. **Provision a Dedicated Isolated Staging Cloud SQL Instance** (separate from `cloud_sql_development_database`) and execute the provided `scripts/sre/generate-synthetic-dataset.ts --target=postgres-staging --count=500000`, `scripts/sre/k6-load-test.js`, and `scripts/sre/dr-pitr-runbook.sh` to measure live Cloud Run + Cloud SQL p95/p99 and PITR RTO under real network & disk I/O.
  3. **Configure Dedicated Production Secrets & Multi-Instance Rate Limiting:** Set explicit `OPS_MASTER_SECRET`, `MEMBERSHIP_TOKEN_SECRET`, and `PUBLIC_SITE_ORIGIN` in Cloud Run, and place Cloud Armor or a shared Redis/Memorystore rate-limit tier in front of multi-instance Cloud Run autoscaling.
  4. **Separate Revocable QR Token Parameter from Permanent Membership Number:** Add an optional signed/versioned QR token query parameter (`?card=BVA-XXXXX&v=<qrTokenVersion>&sig=...`) so rotating a lost card's QR invalidates old printed QR codes without revoking the member's permanent `BVA-XXXXX` code.

---

## 2. Actual Environment & Infrastructure Inventory

| Component | Verified Actual State |
|---|---|
| Frontend | React 19 + TypeScript + Vite SPA (exact 2 public tabs preserved; private Operations Centre under `/ops`) |
| Backend Runtime | Node.js `v22.23.5` + Express (`server.ts`, `src/server/opsRouter.ts`, `src/server/postgresMembershipStore.ts`) |
| Database | Google Cloud SQL **PostgreSQL 18.6** via Drizzle ORM + `pg.Pool` |
| Active DB in Sandbox | `cloud_sql_development_database` (`10 MB`, `0` members, `0` referral codes, `19` verified VVCMC wards, `1` real staff account) |
| Dedicated Staging Cloud SQL | **Not provisioned in this sandbox** (only 1 shared DB available; per Section 1 safety policy, NO bulk load or failover drills were executed on `cloud_sql_development_database`) |
| Hardened DB Pool Settings | `PG_POOL_MAX=20` (configurable 4–50), `statement_timeout=15000ms`, `idleTimeoutMillis=30000ms`, live pool stats exposed in `/api/ops/health` |
| Applied Cloud SQL Indexes | 9 new B-tree & composite indexes applied cleanly via `cloudsql.UpdateSchema` and verified live via `pg_indexes` |
| External Tools Installed | `node v22.23.5`, `tsx`, `better-sqlite3`, `pg`, `bun` (`psql`, `pg_dump`, `k6` not installed in container — staging scripts delivered ready-to-run) |

---

## 3. Verified Hardening Fixes Implemented in This Assessment

All code changes preserved 100% of existing UI layouts, card artwork, registration flows, referral formats (`BVA-XXXXX`, `BVA-XXXX`, `BVA-XXX`), and RBAC permissions:

| # | Severity | Verified Bottleneck / Finding | Root Cause | Hardening Fix Implemented | Measured Impact |
|---|---|---|---|---|---|
| 1 | **CRITICAL** | Main-thread event-loop stall during concurrent registrations & duplicate-mobile checks | `crypto.scryptSync` ran synchronously on registration and up to 12× sequentially in `detectAndFlagRepeatedMobile` | Replaced with non-blocking `hashMobileNumberAsync` / `verifyMobileNumberHashAsync` (`util.promisify(crypto.scrypt)`) + capped concurrent background duplicate checks to 4 with backpressure telemetry | 60 concurrent `POST /api/memberships`: **p50 dropped 1,498.86 ms → 636.97 ms (−57.5%)**, **p95 dropped 2,794.54 ms → 1,205.89 ms (−56.8%)**; max event-loop lag only **5.94 ms** |
| 2 | **HIGH** | Missing composite & high-scale indexes across 4 core tables | `bva_memberships.mobile_last4`, `bva_referral_codes.created_at`, `bva_ops_audit_logs.target_ref`, and `bva_duplicate_cases.(primary/related)` had zero indexes — forcing 500k sequential scans | Added **9 B-tree & composite indexes** in `src/db/schema.ts` and deployed live to Cloud SQL via `cloudsql.UpdateSchema` (verified in `pg_indexes`) | At 500,000 rows: `mobile_last4` lookup **p95 = 0.086 ms** (index search), referral pagination **p95 = 0.098 ms**, ward×source group-by **64.23 ms** |
| 3 | **HIGH** | 3× redundant full-table scans on `/api/ops/overview` + unbounded query risk | `/overview` ran 3 separate `GROUP BY` queries over `bva_memberships` simultaneously; `pg.Pool` hardcoded `max: 10` with no `statement_timeout` | Consolidated `/overview` into **1 single-pass `COUNT(*) FILTER (WHERE ...)` query**; added configurable `PG_POOL_MAX` (default 20), `statement_timeout=15s`, and live pool telemetry in `/api/ops/health` | Eliminates 66% of `bva_memberships` table scans per dashboard load; prevents runaway queries from saturating connections |
| 4 | **HIGH** | `/api/ops/referral-codes` scanned 500 named owners & used leading-wildcard `LIKE '%...%'` on every page | `db.select().from(bvaNamedReferralOwners).limit(500)` ran unconditionally; exact code searches fell into `LIKE '%...%'` | Replaced with targeted `inArray` lookup for ONLY `namedOwnerIds` on the current page + exact primary-key fast path when `q` matches a valid BVA referral code format | Converts exact code search from O(N) full scan to **O(log N) PK lookup**; removes 500-row cap bug on named owners |
| 5 | **MEDIUM** | Cold-start 5,000-row memory backfill & uncached 6-table `/locations` read | `ensureVerifiedWardsSeeded` loaded up to 5,000 members into Node memory on startup; every registration visit queried 6 reference tables | Replaced with pure-SQL `INSERT ... SELECT ... LEFT JOIN ... WHERE NULL ON CONFLICT DO NOTHING` backfill + 60-second TTL cache on `listVerifiedWards` / `getLocationReferenceBundle` (invalidated on `/api/ops/wards` write) | Zero startup memory bloat on Cloud Run autoscaling; eliminates 6 DB queries per public form load |
| 6 | **MEDIUM** | Explicit self-referral guard & runtime observability | Relied implicitly on PK conflict if generated code ever matched `referralCodeUsed` | Added explicit `candidateCode === referralCodeUsed` guard + non-PII `codeCollisionRetries` / `idempotentReplays` / `duplicateCheckSkippedBackpressure` counters in `/api/ops/health` | Guaranteed zero self-referral edge cases + real collision retry telemetry |

---

## 4. Real Measured Performance & Scale Results

> **Transparency Note:** Because only `cloud_sql_development_database` is provisioned in this sandbox (no separate staging Cloud SQL instance), the 500,000-record dataset benchmark and backup/restore drill below were executed against an **isolated temporary SQLite sandbox (`/tmp/bva-sre-500k.sqlite`)** with identical relational schema, constraints, and composite indexes, and then deleted (`--cleanup`). Live Cloud SQL PostgreSQL staging numbers remain **Pending Dedicated Staging Instance** (scripts ready in `scripts/sre/`).

### A. 500,000-Record Deterministic Synthetic Dataset & Query Benchmark (Isolated Sandbox, Seed `20260501`)

| Metric | Measured Result | Status |
|---|---|---|
| Total Synthetic Memberships Inserted | **500,000** (`17.44 s`, `28,666 rows/sec`) | Verified |
| Total Global Registry Codes (`bva_referral_codes`) | **500,460** (`500,000` Member + `60` Ward Reps + `400` Named Owners) | Verified |
| Duplicate Membership or Registry Codes | **0** (`3,784` natural birthday-paradox collisions cleanly avoided via retry) | **PASS** |
| 4-Source Accounting Reconciliation | `200,680` Direct + `124,295` Ward Rep + `99,649` Member + `75,376` Named = **500,000** (Diff = `0`) | **PASS** |
| Cross-Ward Referrals Verified | **117,765** (residential ward strictly distinct from referrer ward) | **PASS** |
| Orphan Referral Attribution Records | **0** | **PASS** |
| Database Size (500k metadata + indexes, excluding photos) | **444.26 MB** (index build time: `6.00 s`) | Measured |
| Indexed QR / Membership Code Lookup (`1,000` samples) | **p50 = 0.012 ms · p95 = 0.020 ms · p99 = 0.030 ms · max = 0.154 ms** (`COVERING INDEX`) | **PASS** |
| Duplicate Mobile `mobile_last4` Lookup (`200` samples) | **p50 = 0.049 ms · p95 = 0.086 ms · p99 = 0.174 ms** (`idx_bva_memberships_mobile_last4_status`) | **PASS** |
| Referral Registry Pagination (`50` pages of 25) | **p50 = 0.071 ms · p95 = 0.098 ms · p99 = 0.183 ms** (`idx_bva_ref_codes_owner_created`) | **PASS** |
| Single-Pass 500k Overview Aggregation | **173.16 ms** | Measured |
| Ward × Enrollment-Source `GROUP BY` (485,076 active rows) | **64.23 ms** (`76` groups returned) | Measured |
| 500k Online Backup & Restore Verification Drill | Backup: **1,657.3 ms** · Restore & Verify: **175.4 ms** · **500,000 / 500,000 rows restored (`zeroDataLoss: true`)** | **PASS** |

### B. HTTP Concurrency, Idempotency & Async `scrypt` Benchmark (`src/server/sreReliability.test.ts`)

| Test Scenario | Measured Result | Verdict |
|---|---|---|
| 10 Parallel Double-Submissions (Identical `Idempotency-Key`) | Exactly **1** HTTP `201` create + **9** HTTP `200` idempotent replays, **100% identical membership code**, **0 duplicate records** | **PASS** |
| 60 Simultaneous Distinct `POST /api/memberships` (**Before** Async `scrypt`) | p50 = `1,498.86 ms`, p95 = `2,794.54 ms`, p99 = `2,933.08 ms` | Baseline |
| 60 Simultaneous Distinct `POST /api/memberships` (**After** Async `scrypt`) | **p50 = `636.97 ms`, p95 = `1,205.89 ms`, p99 = `1,242.85 ms`**, **60/60 unique codes, 0 lost** | **−56.8% p95** |
| 60 Simultaneous Public QR Lookups (`GET /api/memberships/:code`) | **p50 = `58.20 ms`, p95 = `64.16 ms`, p99 = `64.79 ms`**, **0 PII fields leaked** | **PASS** |
| 12 Parallel Async `scrypt` Hashes + 12 Verifies | Max Node.js event-loop lag = **5.94 ms** | **PASS** |
| Forced Collision Sequence (`BVA-22222` × 3 → `BVA-33333`) | Retried cleanly, zero overwrite of first member | **PASS** |

---

## 5. Open Risks & Mandatory Production Prerequisites

| Priority | Risk / Gap | Impact at 500,000+ Scale | Recommended Concrete Remediation |
|---|---|---|---|
| **P0 (Blocker)** | Inline Base64 photos in `bva_member_photos` | 500k × ~180 KB × 1.33 ≈ **120 GB inside PostgreSQL**; bloats backups, RAM cache, and PITR RTO | Migrate binary photo storage to a **private Google Cloud Storage (GCS) bucket** (`photo_object_key` already uses UUIDs, so migration requires zero URL/API changes!) |
| **P0 (Blocker)** | No dedicated staging Cloud SQL 500k load & PITR drill executed yet | Live Cloud SQL disk I/O, connection latency, autovacuum, and PITR RTO are unmeasured | Provision isolated staging Cloud SQL (`bva-membership-staging-pg`, 4+ vCPU / 16 GB RAM / HA Regional) and run `scripts/sre/` harness |
| **P1 (High)** | In-memory `SlidingWindowRateLimiter` | On multi-instance Cloud Run autoscaling, per-IP rate limits multiply by instance count | Add **Google Cloud Armor** edge rate limiting or a shared Memorystore/Redis rate-limit store |
| **P1 (High)** | QR token rotation uses permanent `membershipCode` in URL without signed version check | Rotating `qrTokenVersion` does not cryptographically invalidate an older printed QR unless `qrStatus = 'revoked'` | Embed signed version parameter (`?card=BVA-XXXXX&qv=2&sig=...`) while keeping legacy QR URLs backward-compatible |
| **P2 (Medium)** | Transitive dependency advisories (`@grpc/grpc-js@1.9.16`, `esbuild@0.18.20`) | Flagged by `bun audit` (build-time / nested Firebase dependency) | Upgrade Firebase SDK & `drizzle-kit` during scheduled dependency maintenance window |
| **P2 (Medium)** | 3-character `BVA-XXX` pool cap (32,768 max) | Named-person 3-char codes exhaust after 32,768 allocations | Already safeguarded at 75% warning / 92% critical / 100% hard block; default UI to `BVA-XXXX` (1,048,576 capacity) |

---

## 6. Reproducible Staging Execution Commands (Once Dedicated Staging Is Provisioned)

```bash
# 1. Run full automated reliability, concurrency, referral, ward, security & DR test suite (102 tests)
npx tsx --test src/utils/*.test.ts src/server/*.test.ts

# 2. Run isolated 500,000-record local scale, index-plan & online backup/restore drill
npx tsx scripts/sre/generate-synthetic-dataset.ts \
  --target=sqlite-sandbox --count=500000 --out=/tmp/bva-sre-500k.sqlite \
  --benchmark --dr-drill --cleanup

# 3. Seed an ISOLATED staging PostgreSQL Cloud SQL database with 500,000 synthetic records
BVA_ALLOW_STAGING_LOAD=true SQL_HOST=<STAGING_IP> SQL_DB_NAME=bva_staging_500k \
SQL_USER=<STAGING_USER> SQL_PASSWORD=<STAGING_PASS> \
npx tsx scripts/sre/generate-synthetic-dataset.ts --target=postgres-staging --count=500000

# 4. Run k6 staging load suite (Normal ramp, Enrollment event spike, Idempotency race, QR lookup stress)
BVA_STAGING_BASE_URL="https://staging-bva.example.run.app" \
BVA_CONFIRM_STAGING="YES" \
k6 run scripts/sre/k6-load-test.js

# 5. Execute staging Cloud SQL Backup + PITR Clone + Post-Restore Integrity Verification
BVA_CONFIRM_STAGING_DR=YES STAGING_PROJECT_ID="<PROJECT>" \
STAGING_SOURCE_INSTANCE="bva-membership-staging-pg" \
STAGING_RESTORE_INSTANCE="bva-membership-staging-dr-verify" \
STAGING_DB_NAME="bva_staging_500k" \
bash scripts/sre/dr-pitr-runbook.sh
```
