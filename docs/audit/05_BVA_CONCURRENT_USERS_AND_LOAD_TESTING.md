# 05 — BVA Concurrent Users, Throughput Modeling & Load-Testing Plan

**Honesty & Verification Status:** **NOT TESTED.** Neither the existing `scripts/sre/k6-load-test.js` nor any production-scale load test has been executed against a populated staging database. All throughput numbers below are **analytical engineering bounds** derived from measured `pg_settings` (`max_connections = 50`, `shared_buffers = 128 MB`), measured bundle sizes (`4.29 MB` JS, `87 MB` static media), and inspected SQL queries. They MUST NOT be represented to any client as proven capacity until verified via staging load tests.

---

## 1. Realistic Civic Workload Profile (Rule 10)

A 35 lakh member political platform does **not** have 35 lakh simultaneously logged-in users. Its true workload is **bursty and asymmetric**:
- **Steady-state daily traffic:** 500–5,000 public site visitors, 50–500 registrations/day, 100–1,000 QR verifications/day, 5–25 concurrent `/ops` staff.
- **Campaign / Enrollment Drive Spikes (10×–100×):** 5,000–100,000 citizens visiting within 1–4 hours after a rally, TV/WhatsApp broadcast, or election announcement.
- **Mega-Rally Event Attendance Spikes:** 50–500 volunteer smartphones scanning 10,000–1,00,000 attendees at venue gates within a 60–90 minute window.

---

## 2. Concurrent Visitor Capacity Model (100 to 100,000 Concurrent Visitors)

| Concurrent Visitors | Static CDN Load (Current 4.29 MB JS + Media) | Active Dynamic API Concurrency (Assumed 5%–15% Active) | Current Architecture Outcome (Cloud SQL 1 GB / 50 Conns) | Target Upgraded Architecture Outcome (Cloud Run + PgBouncer + 8vCPU/32GB + Redis + GCS) |
|---------------------|-----------------------------------------------|--------------------------------------------------------|----------------------------------------------------------|----------------------------------------------------------------------------------------|
| **100** | ~0.5 GB egress | 5–15 API reqs | **Pass** (slow mobile load due to 4.29 MB JS) | **Pass (<100 ms API p95)** |
| **500** | ~2.5 GB egress | 25–75 API reqs | **Degraded / Risk of 503** (`max_connections=50` approached) | **Pass (<150 ms API p95)** |
| **1,000** | ~5 GB egress | 50–150 API reqs | **FAIL:** Connection pool exhaustion (`503`) | **Pass** |
| **5,000** | ~25–50 GB egress | 250–750 API reqs | **HARD OUTAGE:** DB connection collapse & Vercel proxy timeouts | **Pass** (with Cloud Run autoscale + Redis cache) |
| **10,000** | ~50–150 GB egress | 500–1,500 API reqs | **HARD OUTAGE** + mobile JS/video timeouts | **Pass** (with direct API domain + Turnstile + CDN media) |
| **50,000** | ~250–750 GB egress | 2,500–7,500 API reqs | **TOTAL COLLAPSE** + severe Vercel egress bill | **Pass** (with Cloud Armor + edge caching + read replica) |
| **100,000** | **0.5–2.0 TB egress** | 5,000–15,000 API reqs | **TOTAL COLLAPSE** (API + massive bandwidth overage) | **Pass for reads; queued/rate-limited writes** (requires CDN offloading + multi-instance Cloud Run + HA PG) |

---

## 3. 35 Lakh Registration Throughput Math (30 to 365 Days + Campaign Spikes)

| Enrollment Horizon | Avg Daily Registrations | Avg Sustained RPS | 10× Campaign Spike RPS | 50× Rally/Broadcast Spike RPS | 100× Extreme Viral Spike RPS |
|--------------------|-------------------------|-------------------|------------------------|-------------------------------|------------------------------|
| **365 days** | 9,589 / day | 0.11 RPS | 1.1 RPS | 5.6 RPS | 11.1 RPS |
| **180 days** | 19,444 / day | 0.23 RPS | 2.3 RPS | 11.3 RPS | 22.5 RPS |
| **90 days** | 38,889 / day | 0.45 RPS | 4.5 RPS | 22.5 RPS | 45.0 RPS |
| **30 days** | 1,16,667 / day | 1.35 RPS | 13.5 RPS | 67.5 RPS | **135.0 RPS** |

### Why Today's Stack Fails Under Spike Registrations
Each `POST /api/memberships` currently executes:
1. CPU-heavy photo decoding/re-encoding (`photoSanitizer.ts`) + `scrypt` mobile hashing.
2. **5-table ACID transaction** inserting a Base64 photo blob into PostgreSQL + updating **22 B-Tree indexes** on `bva_memberships` + indexes on `bva_referral_codes`, `bva_card_issuances`, `bva_referral_records`.
3. Async query scanning `mobile_number_hash` for repeated mobile detection.
- **Current analytical ceiling:** ~**5–15 RPS** on the current ~1 GB RAM / 50-connection Cloud SQL instance.
- **Target upgraded ceiling:** **150–300+ RPS** after offloading photos to GCS, trimming `bva_memberships` to 8–10 indexes, adding PgBouncer, and upgrading Cloud SQL to 8 vCPU / 32 GB RAM SSD.

---

## 4. Event QR Scanner Concurrency Model (1 to 500 Scanners)

Assumes 1 scan every 4–6 seconds per active gate volunteer (~0.2 scans/sec/scanner; burst 0.5 scans/sec/scanner):

| Simultaneous Scanners | Peak Scan RPS | Per-Scan DB Workload Today (`eventPortalRouter.ts:985-1276`) | Today's Verdict (`max_connections=50`) | After Fixes (Counter Column + PgBouncer + Scaled DB) |
|-----------------------|---------------|--------------------------------------------------------------|----------------------------------------|------------------------------------------------------|
| **1–10 scanners** | 2–5 RPS | ~6 SQL ops/scan including `COUNT(DISTINCT membership_code)` | Likely stable for small events (<2,000 attendees) | Effortless (<40 ms p95) |
| **25 scanners** | 5–12 RPS | High lock/CPU contention as attendance table grows | **Degraded** (>1s latency on >10k attendee events) | Smooth (<60 ms p95) |
| **50 scanners** | 10–25 RPS | `COUNT(DISTINCT)` + 3 inserts × 25 RPS saturates 128 MB RAM | **FAIL / Timeouts** | Smooth (<80 ms p95) |
| **100 scanners** | 20–50 RPS | Severe pool & CPU exhaustion | **HARD OUTAGE** | Smooth (<100 ms p95) |
| **500 scanners** | **100–250 RPS** | Total PostgreSQL collapse | **TOTAL COLLAPSE** | **Pass** (with atomic counter + async scan logs + 8vCPU DB + PgBouncer) |

---

## 5. Review of Existing `scripts/sre/k6-load-test.js` & Mandatory Staging Load-Test Plan

### Audit of Existing Script (`scripts/sre/k6-load-test.js`)
- **Exists in repo:** Yes (120+ lines).
- **Status:** **NOT TESTED** — zero recorded execution reports, zero staging 35L dataset runs, and does not yet include the new `/api/event-portal/events/:id/check-in` high-concurrency scanner scenario or admin `ILIKE` search at 35 lakh rows.

### Mandatory Staging Load-Testing Gate (Required Before Any Public/35L Claim)
1. **Seed Isolated Staging DB:** Generate **35,00,000 synthetic `bva_memberships`** rows (never production!), 35L `bva_referral_codes`, 50L `bva_qr_verifications`, and 1L `bva_event_attendance` rows.
2. **Scenario 1 — Registration Spike:** Ramp to **150 RPS** sustained for 15 minutes with synthetic 150 KB JPEGs (GCS target). Gate: `p95 < 800 ms`, `p99 < 1,500 ms`, error rate `< 0.5%`, zero duplicate codes, Cloud SQL CPU `< 70%`.
3. **Scenario 2 — QR Verification Flood:** Ramp to **500 RPS** against random valid/invalid codes. Gate: `p95 < 150 ms`, Redis hit rate `> 85%`, zero DB pool starvation.
4. **Scenario 3 — Mega-Rally Event Check-In:** Simulate **250 concurrent scanner VUs** hitting 1 active event (including 10% intentional duplicate scans & 5% retries with identical `clientRequestId`). Gate: `p95 < 250 ms`, **exact** unique attendance count (`0` double counts).
5. **Scenario 4 — Admin Ops Search & Export at 35L:** 20 concurrent admins filtering by ward, name prefix, and mobile last-4 while Scenario 1 runs. Gate: `p95 < 400 ms` using `EXPLAIN ANALYZE` index-only/bitmap scans (zero `Seq Scan` on `bva_memberships`).
6. **Scenario 5 — Soak & Chaos Test:** 2-hour steady load + simulated Cloud Run instance kill + Cloud SQL HA failover; verify graceful client recovery and zero lost committed registrations.
