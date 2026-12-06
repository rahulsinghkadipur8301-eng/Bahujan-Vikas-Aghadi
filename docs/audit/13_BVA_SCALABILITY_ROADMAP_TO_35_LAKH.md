# 13 — BVA Practical Scalability Roadmap to 35 Lakh (3,500,000) Members

**Design Principle:** Scale infrastructure and engineering complexity **incrementally** based on measured capacity triggers — avoiding premature over-spending while ensuring every security, data-integrity, and photo-storage foundation is built correctly **before** public onboarding.

---

## 1. Five-Stage Engineering & Infrastructure Roadmap

### Stage 1 — Controlled Pilot (0 to 5,000 Members)
- **Timeline:** Week 1–2
- **Goal:** Eliminate split-brain DB, lock down critical security holes, enable reliable pilot demos & small ward events.
- **Infrastructure:**
  - Deploy unified **Google Cloud Run** (`asia-south1`, `min-instances=1`, `max-instances=4`, `PG_POOL_MAX=5`).
  - Configure Vercel `CLOUD_RUN_API_URL` + shared proxy secret; verify `BVA-1P22N` returns `200` on live URL; freeze Neon (read-only).
  - Upgrade Cloud SQL to **2 vCPU / 8 GB RAM** (`max_connections >= 200`), enable **Automated Backups + 7-day PITR + Deletion Protection**.
  - Store `OPS_MFA_ENCRYPTION_KEY`, `MEMBERSHIP_TOKEN_SECRET`, `QR_SIGNING_SECRET` in **Google Secret Manager** (remove `SQL_PASSWORD` fallback).
  - Enable MFA on `veerthakurma2002@gmail.com` and enforce mandatory MFA for all `/ops` staff.
- **Estimated Monthly Cloud Cost:** **₹10,000–₹18,000/mo ($120–$215/mo)**.
- **Exit Gate:** `verify-cloud-sql-unified.mjs` 7/7 pass on live domain + 100% unit tests pass + 1st staging PITR restore drill timed.

### Stage 2 — Public Launch & Ward Enrollment (5,000 to 1,00,000 / 1 Lakh Members)
- **Timeline:** Week 3–5
- **Goal:** Prevent photo bloat, bot floods, QR forgery, and mobile abandonment **before** opening public registration.
- **Engineering Deliverables:**
  - **Private GCS Photo Storage:** Migrate `bva_member_photos` to private GCS bucket (`asia-south1`, Object Versioning + Soft Delete) served via short-lived signed URLs.
  - **Signed QR Tokens + Longer IDs:** Issue HMAC/Ed25519-signed QR payloads (`v2:...`) tied to `qr_token_version`; eliminate public unauthenticated photo scraping.
  - **Bot & Rate-Limit Defense:** Integrate **Cloudflare Turnstile** on `POST /api/memberships` + login endpoints; deploy **Redis** (Memorystore/Upstash) for distributed rate limiting.
  - **Frontend Mobile Rescue:** Code-split 3D Whistle, `/ops`, and `jsPDF` so main JS chunk drops from **4.29 MB -> < 250 kB**; compress 87 MB `public/` media -> WebP/AVIF & offload videos to GCS + Cloud CDN.
  - **Fix Concurrency & Event Portal:** Mandatory `expectedRecordVersion` + orphan photo rollback fix; atomic `unique_attendance_count` on `bva_events`; individual volunteer scanner accounts; root React `ErrorBoundary`.
  - **CI/CD Pipeline:** GitHub Actions enforcing `tsc`, lint, unit tests, `bun audit`, and reproducible `Dockerfile` (`npm ci` + compiled JS).
- **Infrastructure:** Cloud SQL Enterprise **2–4 vCPU / 8–16 GB RAM Regional HA** + PgBouncer + GCS + Redis (1 GB) + Vercel Pro.
- **Estimated Monthly Cloud Cost:** **₹25,000–₹46,000/mo ($300–$550/mo)**.
- **Exit Gate:** Real iPhone Safari & budget Android Chrome QA sign-off; external OWASP ASVS pentest; DPDP privacy notice & erasure workflow reviewed by counsel.

### Stage 3 — Constituency-Wide Growth (1 Lakh to 5 Lakh Members)
- **Timeline:** Week 6–8 (or triggered when DB reaches 50,000 members / 50% CPU)
- **Engineering Deliverables:**
  - **Index & Query Overhaul:** Drop duplicate unique indexes on 8 tables; trim `bva_memberships` from 22 to ~9 purpose-built indexes; add `pg_trgm` GIN index + **keyset/cursor pagination** in `/ops`.
  - **Partition Append-Only Logs:** Monthly range partitioning on `bva_qr_verifications`, `bva_event_scan_events`, `bva_ops_audit_logs`.
  - **Streaming Exports:** Replace in-memory CSV exports with cursor-streamed, row-capped, watermarked async export jobs.
  - **Staging Load Test (5L–10L):** Execute full k6 suite (registration, QR verify, 100 concurrent scanners, admin search).
- **Infrastructure:** Cloud SQL **4 vCPU / 16 GB RAM Regional HA** (100 GB SSD) + PgBouncer + Cloud Run (1–10 inst).
- **Estimated Monthly Cloud Cost:** **₹46,000–₹73,000/mo ($550–$870/mo)**.

### Stage 4 — District & Rally Scale (5 Lakh to 15 Lakh Members)
- **Timeline:** Triggered at > 3,00,000 members or ahead of major campaign drives
- **Infrastructure & Architecture Upgrades:**
  - **Direct Custom API Domain (`api.bva.org.in`):** Route frontend API calls directly to **Google Cloud External HTTP(S) Load Balancer + Cloud Armor WAF -> Cloud Run**, eliminating the Vercel proxy hop, 30s timeout, and 4.5 MB limit.
  - **Cloud SQL Read Replica:** Route `/ops` analytics, dashboards, and CSV exports to a dedicated Read Replica so heavy reporting never impacts live registrations or event check-ins.
  - **Redis Hot Cache:** Cache immutable verified member cards (invalidated on `/ops` edit/revoke) and ward/locality lookups -> 1,000+ QR verifies/sec.
- **Infrastructure:** Cloud SQL **8 vCPU / 32 GB RAM Regional HA** + 1 Read Replica (4 vCPU / 16 GB) + Cloud Armor + Cloud CDN.
- **Estimated Monthly Cloud Cost:** **₹78,000–₹1,25,000/mo ($930–$1,490/mo)**.

### Stage 5 — Full Enterprise Scale (15 Lakh to 35+ Lakh Members)
- **Timeline:** Triggered at > 10,00,000 members or pre-election enrollment surge
- **Infrastructure & Governance:**
  - Cloud SQL **8–16 vCPU / 32–64 GB RAM Regional HA** (200–350 GB SSD autogrow) + Read Replica + Cloud SQL Enterprise Plus Managed Connection Pooling (or HA PgBouncer cluster).
  - Dual-region GCS (`asia-south1` + `asia-south2`) for 35L member photos (~525 GB–1.5 TB) with Cloud CDN signed cookies/URLs.
  - Cloud Run (`min-instances=2`, `max-instances=30+`) with pre-warmed autoscaling ahead of rally broadcasts.
  - **35 Lakh Staging Proof:** Full k6 suite executed against **35,00,000 synthetic staging rows** proving `p95 < 800 ms` registrations @ 150 RPS, `p95 < 250 ms` @ 250–500 event scanners, `< 50 ms` admin search, and timed DR PITR failover.
- **Estimated Monthly Cloud Cost:** **₹1,26,000–₹2,32,000/mo baseline** (₹2.3L–₹4.5L during peak election spike months).

---

## 2. Rollback & Safe Upgrade Principles
- Every schema change MUST be **backward-compatible (expand-and-contract)**: add new columns/indexes `CONCURRENTLY`, deploy dual-read/dual-write code, backfill in throttled batches, and drop obsolete columns/indexes only in a subsequent release.
- Cloud Run revisions retain previous images for **instant < 30-second traffic rollback**.
- Keep automated GCP Billing Alerts at **50%, 80%, 100%** of each stage's budget and Cloud Run `max-instances` caps to prevent runaway spend.
