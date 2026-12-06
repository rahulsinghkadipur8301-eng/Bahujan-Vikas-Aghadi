# 15 — BVA Prioritized Fixes & Engineering Implementation Plan (Top 30 Action Items)

**Execution Order:** Strictly prioritized from **P0 (Immediate Stop-the-Bleeding / Pre-Demo & Pre-Launch)** through **P1 (Scale & Hardening)** to **P2 (35 Lakh Enterprise Proof)**. Do not skip P0 items before exposing public registration.

---

## P0 — Immediate Blockers (Must Complete Before Demo / Public Onboarding)

| # | Action Item | Affected Modules / Systems | Est. Effort | Verification Criteria |
|---|-------------|----------------------------|-------------|-----------------------|
| 1 | **Deploy Unified Cloud Run API & Cut Over Vercel (`CLOUD_RUN_API_URL`)** | `Dockerfile`, Cloud Run, Vercel env vars, `api/index.ts` | 1 day | `scripts/verify-cloud-sql-unified.mjs` passes 7/7 on live `https://bahujan-vikas-aghadi.vercel.app/` (`BVA-1P22N` -> `200`). |
| 2 | **Reconcile & Freeze Legacy Neon Database** | Neon Console, SQL export script | 0.5 day | Confirm zero legitimate un-migrated Neon records; set Neon read-only for 30 days before deletion. |
| 3 | **Verify & Enable Cloud SQL Backups, 7-Day PITR, Regional HA & Deletion Protection** | GCP Cloud SQL (`asia-south1`) | 0.5 day | `gcloud sql instances describe` confirms `deletionProtectionEnabled=true`, `REGIONAL` HA, PITR active. |
| 4 | **Enforce Mandatory TOTP MFA on All Staff & Enable MFA on `veerthakurma2002@gmail.com`** | `src/server/opsRouter.ts`, `bva_staff_accounts` | 0.5 day | 100% of active `system_owner`/`ops_manager` rows have `mfa_enabled = true`; `/ops` blocks non-MFA privileged sessions. |
| 5 | **Remove `SQL_PASSWORD` Crypto Fallbacks & Require Google Secret Manager Keys** | `src/server/opsCrypto.ts`, `src/server/membershipSecurity.ts`, Cloud Run | 1 day | App fails fast on startup in production if `OPS_MFA_ENCRYPTION_KEY`, `MEMBERSHIP_TOKEN_SECRET`, or `QR_SIGNING_SECRET` is unset. |
| 6 | **Upgrade Cloud SQL Tier + Deploy PgBouncer / Managed Pooler & Tune `PG_POOL_MAX`** | GCP Cloud SQL, `src/db/index.ts` | 1–2 days | Cloud SQL >= 2–4 vCPU / 8–16 GB RAM; `PG_POOL_MAX=5` behind PgBouncer; zero connection exhaustion under concurrency. |
| 7 | **Migrate Member Photos from PostgreSQL Base64 to Private Google Cloud Storage (GCS)** | `src/server/postgresMembershipStore.ts`, `membershipApiRouter.ts`, `opsMembersV7Router.ts`, GCS | 5–7 days | New photos upload to private GCS bucket; existing row migrated + verified by SHA-256; served only via short-lived signed URLs. |
| 8 | **Add Cryptographic QR Signatures (HMAC/Ed25519) & Lengthen New Membership IDs** | `src/utils/membershipRules.ts`, `membershipApiRouter.ts`, `eventPortalRouter.ts`, Card UI | 3–4 days | Unsigned/forged QR payloads rejected at check-in; `/verify` & `/photos` require signed QR token or auth; enum brute force blocked. |
| 9 | **Add Cloudflare Turnstile (CAPTCHA) to Public Registration & Login Endpoints** | Registration UI, `/ops` & `/event` login UI, backend verification middleware | 2 days | Automated headless `POST /api/memberships` without valid Turnstile token returns `403`. |
| 10 | **Replace In-Memory Rate Limiters with Distributed Redis (Memorystore/Upstash) + Cloud Armor** | `src/server/membershipSecurity.ts`, `eventPortalRouter.ts`, GCP Cloud Armor | 3 days | Burst requests spread across multiple Cloud Run instances enforce exact shared rate limit (`429`). |

---

## P1 — Critical Scalability, Integrity, Mobile & Security Fixes (Before 1 Lakh Members)

| # | Action Item | Affected Modules / Systems | Est. Effort | Verification Criteria |
|---|-------------|----------------------------|-------------|-----------------------|
| 11 | **Fix Orphan Photo Commit Bug & Enforce Mandatory `expectedRecordVersion`** | `src/server/opsMembersV7Router.ts:564-922` | 1 day | Unit/integration test proves missing version -> `400`; version conflict throws inside tx -> `409` + 0 orphan photo rows. |
| 12 | **Replace Event Check-In `COUNT(DISTINCT)` with Atomic Counter + Short Transaction** | `src/server/eventPortalRouter.ts:1032-1276`, `bva_events` | 2 days | Check-in executes 1 short transaction + atomic counter update; zero `COUNT(DISTINCT)` on scan path. |
| 13 | **Replace Single Shared Event Organizer Login with Per-Volunteer Scanner Accounts/Tokens** | `src/server/eventPortalRouter.ts`, `bva_event_organizer_accounts`, `/ops` | 3–4 days | Each gate volunteer has revocable credentials; member photo displayed on scanner screen; `manual_code` supervisor-gated. |
| 14 | **Code-Split Frontend Bundle (4.29 MB -> < 250 kB Main Chunk)** | `src/App.tsx`, `vite.config.ts`, 3D & `/ops` imports | 3–4 days | Vite build shows main `index-*.js` `< 250 kB` raw (`< 80 kB` gzip); `/event/*` loads 0 KB of Three.js/GSAP/Ops. |
| 15 | **Compress 87 MB `public/` Media & Offload Videos to GCS + Cloud CDN** | `public/videos/*`, `public/images/*`, `bva_whistle.glb`, GCS CDN | 2–3 days | PNGs converted to WebP/AVIF (<200 KB); GLB Draco-compressed; MP4s served from Cloud CDN with `preload="none"`. |
| 16 | **Drop Duplicate Unique Indexes (8 Tables) & Prune `bva_memberships` Indexes (22 -> ~9)** | `src/db/schema.ts`, versioned SQL migration | 2 days | `pg_indexes` confirms 0 duplicate unique indexes and <= 10 lean indexes on `bva_memberships`. |
| 17 | **Fix Admin `ILIKE`/`OFFSET` Search with `pg_trgm` GIN Index + Keyset Pagination** | `src/server/opsMembersV7Router.ts:149`, SQL migration | 2–3 days | `EXPLAIN ANALYZE` on 35L staging rows shows Index/Bitmap Scan `< 50 ms` (0 `Seq Scan`). |
| 18 | **Remove Unused `@google/genai` & `better-sqlite3`, Patch All 6 `bun audit` CVEs** | `package.json`, lockfile | 1 day | `bun audit` reports 0 Critical and 0 High vulnerabilities. |
| 19 | **Harden `Dockerfile` (Multi-Stage Compiled JS + `npm ci` with Lockfile) & Add GitHub Actions CI** | `Dockerfile`, `.github/workflows/ci.yml` | 2 days | Reproducible Docker build; PRs automatically gated on `tsc`, lint, unit tests, and `audit`. |
| 20 | **Fix the 1 Failing Unit Test (`129/130`) & Enable `tsconfig.json` `"strict": true`** | Failing test suite, `tsconfig.json` | 2 days | 100% unit tests pass (`0 fail`) and `tsc --noEmit` passes in strict mode. |
| 21 | **Add Global React `ErrorBoundary`, Security Headers (CSP/HSTS) & Fix TCP SSL Flag** | `src/App.tsx`, `server.ts`, `vercel.json`, `src/db/index.ts:89-106` | 1–2 days | Forced UI error shows graceful bilingual fallback; Mozilla Observatory / SecurityHeaders grade A; `rejectUnauthorized: true` on TCP. |
| 22 | **Add Missing Foreign Key Constraints (6 Child Tables) & Clean Up 3 Unused Legacy Tables** | `src/db/schema.ts`, additive SQL migration | 1–2 days | `information_schema` confirms referential FKs on all member child tables; 0 orphan records. |
| 23 | **Configure GCP Cloud Monitoring Dashboards, Pager Alerts, Billing Budgets & WORM Audit Sink** | GCP Monitoring, Logging, Billing | 2 days | Simulated 5xx spike & budget threshold fire real alerts; audit logs stream to locked sink. |
| 24 | **Execute & Time First Staging PITR Disaster Recovery Drill** | `scripts/sre/dr-pitr-runbook.sh` | 1 day | Signed DR drill report recording exact backup time, PITR clone RTO, and 6/6 SQL integrity checks. |
| 25 | **Upgrade Mobile QR Decoder (`BarcodeDetector` + `zxing-wasm`) & Run Real iPhone/Android QA** | `src/components/EventMobileQrScanner.tsx`, Card PDF export | 2–3 days | Verified on physical iPhone Safari & budget Android Chrome (4G, sunlight, ID-1 print accuracy). |

---

## P2 — High-Scale 35 Lakh Enterprise Readiness & Compliance

| # | Action Item | Affected Modules / Systems | Est. Effort | Verification Criteria |
|---|-------------|----------------------------|-------------|-----------------------|
| 26 | **Complete DPDP Act 2023 Legal Review + Implement Consent Versioning & Erasure Workflow** | Registration UI, `/ops`, Privacy Policy, DB schema | 2–3 wks | Legal sign-off; tested member data correction/anonymization workflow & 72-hour breach SOP. |
| 27 | **Partition Append-Only Log Tables (`bva_qr_verifications`, `bva_event_scan_events`, `bva_ops_audit_logs`)** | PostgreSQL monthly range partitions + retention job | 2–3 days | Automated partition creation + archival verified in staging without table locks. |
| 28 | **Move Production API to Direct Custom Domain (`api.bva.org.in`) + Cloud Armor + Read Replica** | GCP Load Balancer, Cloud Armor, Cloud SQL Read Replica | 3–4 days | Frontend calls `api.bva.org.in` directly (bypassing Vercel proxy hop); `/ops` analytics & streaming exports run on Read Replica. |
| 29 | **Execute Full 35 Lakh Staging Load Test Suite (k6: 150 RPS Reg, 500 RPS Verify, 250–500 Scanners)** | Isolated 35L staging DB + `scripts/sre/k6-load-test.js` | 3–5 days | Published k6 report meeting all latency/error SLAs at 35,00,000 stored rows. |
| 30 | **Commission Independent External OWASP ASVS Penetration Test & Fix Findings** | External security firm + engineering remediation | 1–2 wks | Clean retest certificate covering auth, RBAC, QR integrity, API enumeration, and GCP perimeter. |
