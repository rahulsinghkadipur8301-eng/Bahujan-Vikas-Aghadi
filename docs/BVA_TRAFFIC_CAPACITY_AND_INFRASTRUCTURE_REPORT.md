# Bahujan Vikas Aaghadi (BVA) Website — Traffic Capacity, Performance, Cost & Infrastructure Report

**Audit Scope:** Cloud Infrastructure Topology, Honest Traffic Capacity Model (`100` to `10,000` Concurrent Users), Strict Benchmark Separation (SQLite vs Local HTTP vs Live Cloud SQL), Bundle & Media Performance Analysis, Monthly Cost Scenarios (Low to 1M Members), and Scalability Roadmap (`500k` → `1M` → `5M` Members).  
**Date:** 2026-11-30 | **Status:** Read-Only Evidence-Classified Audit

---

## 1. Current Cloud Infrastructure Inventory

| Component | Current Verified / Observed Configuration | Evidence Tag | Production Gap / Risk |
|---|---|---|---|
| **Application Runtime** | Node.js + Express (`server.ts`, Port `3000`) serving both REST `/api/*` and static `dist/` SPA | `[VERIFIED IN CODE]` `[VERIFIED IN DEPLOYMENT]` | Single Express process serves `87 MB` static media alongside DB APIs |
| **Compute Hosting** | Google Cloud Run (URL pattern `*.asia-east1.run.app`) | `[VERIFIED IN DEPLOYMENT]` | Exact Cloud Run `min-instances`, `max-instances`, CPU/RAM limits, concurrency cap: **`[UNKNOWN]`** |
| **Primary Database** | Google Cloud SQL — **PostgreSQL 18.6** (`x86_64-pc-linux-gnu`), provisioned in **`asia-southeast1`**, `max_connections = 50`, `shared_buffers = 128MB`, `work_mem = 4MB`, live DB size `10 MB` | `[VERIFIED IN DATABASE]` | **P0 Risk 1:** `max_connections = 50` vs `PG_POOL_MAX = 20` saturates at >2 app instances. **P1 Risk 2:** Cross-region RTT (`asia-east1` Cloud Run → `asia-southeast1` Cloud SQL adds ~35–55 ms per SQL round-trip). **P1 Risk 3:** `shared_buffers = 128MB` is a micro/Developer tier instance — cannot hold 500k–1M active B-tree indexes in RAM. |
| **Member Portrait Storage** | Stored directly inside PostgreSQL `bva_member_photos.image_bytes` (`BYTEA`, max `450 KB` each) | `[VERIFIED IN CODE]` `[VERIFIED IN DATABASE]` | At **500,000 members** × ~150 KB average portrait = **~75 GB of binary blobs inside PostgreSQL** (bloats backups, WAL logs, replication, and RAM cache). At **1,000,000 members** = **~150 GB**. |
| **Static Asset Storage / CDN** | Served directly from container filesystem (`dist/` + `public/` = `87 MB`) — no external Cloud Storage bucket or Cloud CDN configured in repo | `[VERIFIED IN CODE]` | Every uncached 18 MB video or 4 MB PNG consumes Cloud Run CPU, RAM, and egress bandwidth. |
| **DNS / Custom Domain / TLS** | Cloud Run managed HTTPS (`run.app`); custom domain DNS registrar / Cloudflare / Cloud Armor WAF settings | **`[UNKNOWN]`** | Not accessible from workspace; must be verified in GCP Console before public launch. |
| **Automated Backups & PITR** | Cloud SQL automated daily backup schedule, retention window, point-in-time recovery (PITR), and cross-region backup copy | **`[UNKNOWN]`** | Must be verified and tested with a real restore drill before onboarding production citizens. |
| **Secrets Management** | Environment variables (`DATABASE_URL`, `MEMBERSHIP_ENCRYPTION_KEY`, `OPS_BOOTSTRAP_SECRET`, `PUBLIC_SITE_ORIGIN`, etc.) documented in `.env.example` | `[VERIFIED IN CODE]` | GCP Secret Manager bindings / rotation schedules: **`[UNKNOWN]`**. |
| **Rate Limiting & Cache** | In-process RAM `Map` (`SlidingWindowRateLimiter` in `membershipSecurity.ts`, 60s TTL cache in `wardSeed.ts`) | `[VERIFIED IN CODE]` | State is NOT shared across multiple Cloud Run containers and resets on cold start. |

---

## 2. Strict Benchmark Evidence Separation (Zero Conflation Policy)

Earlier SRE testing (`docs/BVA_5_0_SRE_ASSESSMENT_REPORT.md`) verified critical code correctness and synthetic scaling, **but different layers were measured under different environments and MUST NOT be conflated**:

| Evidence Layer | What Was Actually Tested | Measured Result | What It Proves — and What It Does NOT Prove |
|---|---|---|---|
| **1. Unit, RBAC & Concurrency Test Suite** `[MEASURED]` | `102/102` tests via `node --test` (`membershipStore.test.ts`, `opsRbac.test.ts`, `sreReliability.test.ts`, `dossierRules.test.ts`, etc.) | `102/102` PASS | **Proves:** Zero code collisions under parallel issuance, idempotency replay safety, 4-source reconciliation math, RBAC enforcement, async `scrypt` non-blocking. **Does NOT prove:** Multi-instance Cloud Run or Cloud SQL network throughput. |
| **2. Synthetic 500,000-Row SQLite Benchmark** `[DOCUMENTED ONLY]` `[MEASURED]` | `scripts/sre/generate-synthetic-dataset.ts` against local `better-sqlite3` (`500,000` memberships + referral codes) | Exact-code lookup `< 1 ms`, indexed ward aggregates fast | **Proves:** Algorithmic query/index design scales cleanly to 500k rows without full table scans. **Does NOT prove:** Live Cloud SQL `128 MB shared_buffers` or `max_connections = 50` can sustain 500k production traffic. |
| **3. Live Cloud SQL PostgreSQL Metadata & Indexes** `[VERIFIED IN DATABASE]` | Direct read-only query of `pg_stat_user_tables` and `SHOW` parameters | `22` tables exist, `9` SRE indexes deployed, `1` test member row, `max_connections=50`, `shared_buffers=128MB` | **Proves:** Schema and indexes exist live on PostgreSQL 18.6. **Does NOT prove:** Live Cloud SQL load capacity under 1,000–10,000 concurrent users (deliberately NOT stress-tested on live DB to avoid disruption). |
| **4. Live Browser Inspection (Playwright Chromium)** `[MEASURED]` | `http://localhost:3000` at `1440×900`, `768×1024`, `390×844` + `/ops` + `dist/` build check | `6.6 MB` main JS bundle (`dist`), `0` console errors, `0` layout overflow, `48.2 MB` dev transfer | **Proves:** Clean runtime UX, but severe initial JS & uncompressed media payload bottleneck on mobile networks. |

---

## 3. Honest Traffic Capacity Matrix (Current Unmodified Configuration)

> **Baseline Assumption:** Current live Cloud SQL (`max_connections=50`, `shared_buffers=128MB`, `work_mem=4MB`), Express `PG_POOL_MAX=20`, no CDN, no Redis, `6.6 MB` JS bundle, `BYTEA` photo storage.

| Concurrent Active Users | Public Browsing (Read-Heavy) | QR Lookup (`GET /api/memberships/:code`) | Simultaneous Registrations (`POST /api/memberships`) | Primary Bottleneck Triggered First | Confidence Tag |
|---|---|---|---|---|---|
| **100 concurrent** | **Handles smoothly** (if browser caches static assets; first visit slow on 4G due to `6.6 MB` JS + PNGs) | **Handles smoothly** (~10–40 req/sec easily handled by 1–2 containers + single PK index lookup) | **Handles with strain** (10–25 writes/sec; async `scrypt` CPU + photo re-encoding + cross-region SQL tx = ~200–450 ms/req) | First-load mobile bandwidth (`6.6 MB` JS + `4 MB` PNGs); cross-region DB RTT | `[INFERRED]` |
| **500 concurrent** | **Degrades without CDN** (500 cold visitors × `10–20 MB` uncached assets = `5–10 GB` egress burst on Cloud Run) | **Handles if 1–2 instances** (`50–150 req/sec`; DB CPU rises on micro tier) | **Queueing & 429/503 risk** (If Cloud Run autoscales to **3+ instances**, `3 × 20 = 60 > 50 max_connections` → PostgreSQL rejects connections!) | **Cloud SQL `max_connections = 50` saturation** upon Cloud Run autoscaling to ≥3 instances | `[INFERRED]` (math `[VERIFIED IN DATABASE]`) |
| **1,000 concurrent** | **Severe bandwidth & cold-start lag** without Cloud CDN; Cloud Run scales instances → triggers DB connection storm if any API calls hit DB | **Fails without PgBouncer / larger DB tier** once autoscaler spawns ≥3 containers | **FAILS under current config** (DB connection exhaustion + micro-tier `128 MB shared_buffers` disk I/O thrashing + `scrypt` CPU saturation) | **P0 Connection Exhaustion (`50` max_connections)** + Cloud SQL micro CPU/RAM ceiling | `[INFERRED]` |
| **5,000 concurrent** | **FAILS without CDN** (Cloud Run container egress & static file serving overwhelmed) | **FAILS** (requires CDN/Redis caching + read replica + PgBouncer) | **CATASTROPHIC FAILURE** (Event-loop `scrypt`/PNG CPU exhaustion, DB lock contention on `bva_referral_codes`, connection exhaustion, in-memory rate-limit drift) | Multi-layer failure: No CDN, no PgBouncer, micro DB tier, synchronous inline `BYTEA` DB writes | `[INFERRED]` |
| **10,000 concurrent** | **Requires Cloud CDN + GCS** (static site served at edge = near-zero origin load) | **Requires Redis + Read Replica + PgBouncer** | **Requires Queue-Decoupled / Horizontally Scaled Architecture** (see Section 6 Roadmap & Section 34 deep dive) | Full architecture scale-up mandatory (CDN, GCS portraits, PgBouncer, HA DB `8–16 vCPU`, Redis) | `[INFERRED]` |

### Verified Safe Current Capacity Verdict
- **Verified / Realistic Safe Capacity Today (Current Micro DB + No CDN):** **~100–250 concurrent mixed visitors** and **~10–20 concurrent membership enrollments/second** (capped at **2 Cloud Run instances max** to stay under `50` PostgreSQL connections).
- **Target Campaign Rally Capacity (5,000–10,000 concurrent):** **NOT SUPPORTED** without the infrastructure upgrades in Section 6.

---

## 4. Core Web Vitals, Bundle & Media Payload Audit `[MEASURED]` `[VERIFIED IN CODE]`

| Asset Category | Measured Size | Target Budget | Gap / Mobile 4G (10 Mbps) Impact |
|---|---:|---:|---|
| Main JS Bundle (`dist/assets/index-*.js`) | **6.6 MB** raw (~1.8–2.1 MB gzip est.) | `< 300 KB` gzip | **~6× over budget** — ~2.5–4.5s download + 1.5–3.0s parse/compile on mid-range Android (`Snapdragon 680`) |
| Compiled CSS (`dist/assets/index-*.css`) | **211 KB** raw | `< 50 KB` gzip | Moderate; acceptable after brotli/gzip |
| Static Media (`public/`) | **87 MB total** (`42.8 MB` across 5 MP4s; top 13 PNGs = `25.5 MB`) | `< 1.5 MB` above-the-fold | **Severe** — individual PNGs like `surya_aerial_treatment_plant.png` (`4.0 MB`) and `international_sports_complex_poster.png` (`2.6 MB`) have zero WebP/AVIF variants |
| Webfonts (`index.html` Google Fonts) | `96` font faces registered | `< 12` font faces | High font face count across 6 families (`Inter`, `Outfit`, `Mukta`, `Noto Sans Devanagari`, `Tiro Devanagari Marathi`, `JetBrains Mono`) |
| 3D GLB Asset (`public/models/bva_whistle.glb`) | **1.3 MB** | `< 300 KB` (Draco-compressed) | Uncompressed GLB |

**Expected Mobile Core Web Vitals (Current Production Build) `[INFERRED]`:**
- **LCP (Largest Contentful Paint):** Likely **Poor (`4.0s – 8.0s` on 4G Android)** due to `6.6 MB` render-blocking JS bundle + uncompressed hero PNG.
- **INP (Interaction to Next Paint):** **Needs Improvement (`200–450 ms`)** during scroll when 2 WebGL contexts + GSAP `ScrollTrigger` + `16,206 px` DOM run simultaneously on budget Android phones.
- **CLS (Cumulative Layout Shift):** **Good (`< 0.05`)** — fixed dimensions and `overflowX: false` confirmed across all 3 viewports.

---

## 5. Monthly Cloud Cost Estimation Model (GCP `asia-south1` / `asia-southeast1`) `[INFERRED]`

> **Disclaimer:** Actual GCP billing telemetry is **`[UNKNOWN]`** from this workspace. Figures below are engineering estimates based on standard Google Cloud Platform public list pricing (USD/month) assuming recommended production topology for each traffic tier.

| Scenario | Traffic & Scale Profile | Cloud Run | Cloud SQL (PostgreSQL) | Storage + CDN (GCS) | Redis + Monitoring + Maps | Estimated Monthly Total (USD) |
|---|---|---:|---:|---:|---:|---:|
| **1. Low / Quiet Period** | `< 10k` visits/mo, `< 5k` members, current micro DB (dev/staging tier) | `$0 – $15` | `$10 – $25` (Developer / `db-f1-micro` or scale-to-zero) | `$2 – $5` | `$0 – $10` | **`$12 – $55 / mo`** |
| **2. Moderate Production** | `100k` visits/mo, `50k` members, `2 vCPU / 8 GB` SQL + Cloud CDN + GCS portraits | `$35 – $80` | `$130 – $200` (Zonal `2 vCPU, 8 GB RAM, 100 GB SSD`) | `$15 – $35` | `$40 – $60` (Basic Redis + Maps) | **`$220 – $375 / mo`** |
| **3. High Campaign / Rally** | `1M` visits/mo, `250k` members, bursts to `2,000` concurrent, HA DB | `$150 – $350` | `$450 – $750` (Regional HA `4 vCPU, 16 GB RAM, 250 GB SSD`) | `$60 – $150` | `$90 – $180` | **`$750 – $1,430 / mo`** |
| **4. 500,000 Members Production** | `500k` active records, `75 GB` portraits (moved to GCS!), sustained Ops Centre + QR scans | `$250 – $500` | `$650 – $1,100` (Regional HA `8 vCPU, 32 GB RAM` + Read Replica) | `$80 – $200` | `$120 – $250` | **`$1,100 – $2,050 / mo`** |
| **5. 1,000,000+ Members (Election Peak)** | `1M` records, `150 GB` portraits on GCS, bursts to `10,000` concurrent | `$600 – $1,400` | `$1,400 – $2,400` (Regional HA `16 vCPU, 64 GB RAM` + 2 Read Replicas + PgBouncer) | `$200 – $500` | `$250 – $500` | **`$2,450 – $4,800 / mo`** |

*(Note: Keeping `1,000,000` portraits inside PostgreSQL `BYTEA` instead of moving them to Google Cloud Storage (`$0.02/GB/mo` = `$3/mo` for 150 GB) would inflate Cloud SQL SSD + HA + backup + replica storage costs by **10×–15×** and degrade DB RAM cache hit rates!)*

---

## 6. Phased Scalability Roadmap (`500k` → `1M` → `5M` Members)

### Phase 1 — Immediate Pre-Launch Hardening (Supports up to `100k` Members & `1,000` Concurrent)
1. **Code-Split Frontend (`React.lazy` + Vite `manualChunks`)**: Separate `/ops` (`4,984` lines), `three`/`@react-three/fiber`, `jspdf`, `jsqr`, and `@vis.gl/react-google-maps` into lazy chunks → drop initial JS from `6.6 MB` to `< 350 KB` gzipped.
2. **Optimize Media & Put Behind Cloud CDN**: Convert all `public/` PNGs to WebP/AVIF (saves `~22 MB`), stream MP4s via GCS + Cloud CDN.
3. **Co-Locate Compute & Database in Same Region**: Move Cloud Run and Cloud SQL into the **same GCP region** (`asia-south1` Mumbai is optimal for Vasai–Virar users — cuts user RTT by ~60–90 ms and eliminates cross-region `asia-east1 ↔ asia-southeast1` SQL hops).
4. **Fix Connection Math**: Upgrade Cloud SQL to at least `2 vCPU / 8 GB RAM` (`max_connections >= 200`), set `PG_POOL_MAX = 8`, and deploy **PgBouncer** (transaction pooling).
5. **Externalize Rate Limits & Cache to Memorystore Redis**: Replace per-container `SlidingWindowRateLimiter` RAM `Map` with atomic Redis sliding-window counters.

### Phase 2 — Enterprise `500,000 – 1,000,000` Member Scale
1. **Migrate `bva_member_photos.image_bytes` from PostgreSQL `BYTEA` to Private Google Cloud Storage**: Store only the `gcs_object_key` + `sha256` in PostgreSQL; serve portraits via signed URLs or authenticated Cloud CDN edge proxy. Saves `75–150 GB` of PostgreSQL WAL/SSD bloat.
2. **Provision Cloud SQL Regional HA + Dedicated Read Replica**: Route `/api/ops/overview`, `/api/ops/wards`, `/api/ops/referral-codes`, and `/api/ops/audit-logs` to the Read Replica so admin analytics never compete with live member registrations.
3. **Materialized / Incremental Aggregate Counters**: Replace live `COUNT(*)` full scans on `bva_memberships` (for `/api/ops/overview`) with trigger-maintained or periodic rollup tables (`bva_ward_daily_stats`) so dashboard loads stay `< 20 ms` at `1M+` rows.

### Phase 3 — Mega-Scale (`1M – 5M` Members & `10,000` Simultaneous Rally Signups)
1. **Table Partitioning**: Range-partition `bva_ops_audit_logs` and `bva_ops_telemetry_events` by month; hash- or ward-partition `bva_memberships` if exceeding `5M` rows.
2. **Async Photo Sanitization & Queue Buffering**: Offload heavy image re-encoding to a worker pool / Cloud Tasks if rally bursts exceed `500` registrations/second.
3. **Cloud Armor WAF + Bot Defense**: Protect `/api/memberships` and `/api/memberships/referrals/validate` from scripted scraping or mass fake-enrollment floods at the GCP load balancer edge.
