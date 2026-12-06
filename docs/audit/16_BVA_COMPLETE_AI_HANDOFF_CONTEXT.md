# 16 — BVA Complete AI & Senior Engineer Handoff Context

**Purpose:** Single self-contained, 100% evidence-backed technical briefing enabling any senior engineer or AI coding agent to pick up the Bahujan Vikas Aghadi (BVA) Digital Platform immediately without guessing, breaking production data, or repeating prior discoveries.

---

## 1. Ground Truth Repository & Runtime Facts

- **Project Type:** Full-stack TypeScript/React 19 SPA + Express 4 REST API + Drizzle ORM + PostgreSQL 18.6 (`221` files across `src/`, `api/`, `scripts/`, `db/`).
- **Live Public Website:** `https://bahujan-vikas-aghadi.vercel.app/` (**CAUTION:** Still serving an older deployment connected to **Neon PostgreSQL** as of Dec 2, 2026!).
- **Authoritative Original Database:** Google Cloud SQL PostgreSQL 18.6 (`cloud_sql_development_database`, currently `12.11 MB`, accessed locally via Cloud SQL Auth Proxy Unix socket `provider=google_cloud_sql`, `transport=unix_socket`).
- **CRITICAL INVARIANT — NEVER VIOLATE:**
  - **NEVER** drop, truncate, reset, or run unreviewed `drizzle-kit push` against the original Cloud SQL database.
  - **Preserve** the original live membership record **`BVA-1P22N`** (Hitendra Thakur, `VVCMC-W07`, `VIVA College Road`, `active`, 31,536-byte JPEG photo), the **2 `system_owner` accounts** (`ayushsingh1356ma@gmail.com`, `veerthakurma2002@gmail.com`), the **1 event organizer account**, and the **seeded VVCMC geo directory** (19 wards, 94 localities, 295 aliases, 168 ward-locality relations).
  - **DO NOT** migrate production back to Neon. The architectural mandate is **ONE unified original Google Cloud SQL PostgreSQL database** fronted by a **Google Cloud Run** API (`Dockerfile` + `server.ts`), with Vercel forwarding `/api/*` via `api/index.ts` (and later direct `api.bva.org.in` custom domain).

---

## 2. Exact Codebase Architecture Map

| Path | Responsibility | Known Issues / Watchouts |
|------|----------------|--------------------------|
| `server.ts` | Unified Express API server (dev Vite + prod `API_ONLY=true` Cloud Run mode) | Mounts `/healthz`, `/api/health`, `/api/memberships`, `/api/ops`, `/api/event-portal`. Needs Helmet/CSP headers & graceful SIGTERM shutdown audit. |
| `api/index.ts` | Vercel serverless proxy (`/api/*` -> `CLOUD_RUN_API_URL`) | Intentionally initializes **zero** DB pools; requires `CLOUD_RUN_API_URL` & `BVA_PROXY_SHARED_SECRET` set in Vercel. |
| `src/server/cloudRunSecurity.ts` | Shared-secret proxy forwarding & Cloud Run trust boundary | Review CORS & `X-Forwarded-For` spoofing before direct domain cutover. |
| `src/db/index.ts` | `pg.Pool` & Drizzle initialization | `PG_POOL_MAX = 20` (too high for current `max_connections = 50`!); `rejectUnauthorized: false` on TCP SSL lines 89/97/106. |
| `src/db/schema.ts` | 35 PostgreSQL tables | Duplicate unique indexes on 8 tables (22 indexes on `bva_memberships`); missing FKs on 6 child tables; 3 unused legacy tables (`users`, `audit_logs`, `cms_records`). |
| `src/server/postgresMembershipStore.ts` | ACID 5-table membership registration, photo storage, referral validation | Stores Base64 photos in `bva_member_photos.data_base64` (MUST move to private GCS); `.catch(() => {})` swallows repeated-mobile flagging errors on line 687. |
| `src/server/membershipApiRouter.ts` | Public registration, ward/locality lookup, `/photos/:key`, `/:code` verify | Missing Turnstile/CAPTCHA; public `/:code` & `/photos/:key` allow `BVA-XXXXX` enumeration; writes to `bva_qr_verifications` synchronously on every read. |
| `src/server/membershipSecurity.ts` | Rate limiting, HMAC personal access token, IP/mobile hashing | Process-local `Map` rate limiter; falls back to `SQL_PASSWORD`/random bytes if `MEMBERSHIP_TOKEN_SECRET` is unset (lines 16–26). |
| `src/server/opsCrypto.ts` | Staff `scrypt` passwords, AES-256-GCM TOTP MFA encryption | Falls back to `SQL_PASSWORD` if `OPS_MFA_ENCRYPTION_KEY` is unset (lines 8–17) — **rotating DB password breaks staff MFA!** |
| `src/server/opsRouter.ts` | `/ops` auth, TOTP MFA, RBAC, overview, referrals, wards, duplicates, staff, audit | 2nd `system_owner` currently has `mfa_enabled = false`. |
| `src/server/opsMembersV7Router.ts` | `/ops` member search, profile, edit, revision history, saved filters | `ILIKE '%search%'` + `OFFSET` (lines 149–158) won't scale to 35L; `expectedRecordVersion` optional (line 587); **orphan photo commit bug** on version conflict (lines 892–922). |
| `src/server/eventPortalRouter.ts` | `/event/*` organizer auth, event CRUD, live stats, atomic QR check-in | Strong `ON CONFLICT DO NOTHING` deduplication + `clientRequestId` idempotency; **but** single shared account (no MFA), `COUNT(DISTINCT)` on every scan (lines 1032–1045), non-transactional side effects. |
| `src/components/EventPortalView.tsx` & `EventMobileQrScanner.tsx` | Mobile-first Event Portal & camera QR scanner (`jsQR@1.4.0`) | `jsQR` unmaintained; real iOS Safari / Android Chrome testing `NOT TESTED`; `Event QR Scanner` button placed directly above `Restricted Access`. |
| `src/App.tsx` & `vite.config.ts` | SPA routing & Vite 8 build | Main chunk is **4.29 MB (1.12 MB gzip)**; no root React `ErrorBoundary`; `public/` has **87 MB** unoptimized videos/PNGs; `vite.config.ts:19` uses `__dirname`. |
| `Dockerfile` | Cloud Run production container (`node:22-bookworm-slim`) | Omits `package-lock.json` (`npm install` unpinned) and runs `tsx` at runtime instead of pre-compiled JS. |
| `scripts/sre/` | `k6-load-test.js`, `dr-pitr-runbook.sh` | Both exist as scripts only — **NOT TESTED** against populated staging data. |
| `scripts/verify-cloud-sql-unified.mjs` | 7-check parity verifier (health, `BVA-1P22N`, photo bytes, organizer auth) | Passes 7/7 locally (`http://localhost:3000`); fails on live Vercel until Cloud Run cutover. |

---

## 3. Verified Live Database & Dependency Snapshot

- **PostgreSQL `pg_settings`:** `PostgreSQL 18.6`, `max_connections = 50`, `shared_buffers = 128 MB`, `effective_cache_size = 788 MB`, `work_mem = 4 MB`, `wal_level = replica`, `autovacuum = on`.
- **Unit Tests:** `npx tsx --test src/server/*.test.ts src/utils/*.test.ts` -> **130 total: 129 pass, 1 fail** (fix before CI enforcement).
- **`bun audit`:** **6 vulnerabilities** (1 Critical `cross-spawn@7.0.6`, 2 High `ws@8.22.0` via unused `@google/genai` & `@grpc/grpc-js@1.9.16`, 2 Moderate `esbuild@0.18.20` & `uuid@9.0.1`, 1 Low `@grpc/grpc-js`).
- **Missing External Cloud Evidence (`UNKNOWN` from sandbox):** Cloud SQL GCP tier/disk/region/HA/PITR/Deletion Protection, Cloud Run deployment config, Vercel production env vars, actual GCP/Vercel billing, and Neon row contents.

---

## 4. Exact Audit Report Directory Index (`/docs/audit/`)

1. `01_BVA_EXECUTIVE_TECHNICAL_SUMMARY.md` — Executive summary, Top 10 findings, status matrix, all **60 Final Questions answered**
2. `02_BVA_COMPLETE_TECHNOLOGY_INVENTORY.md` — Full dependency/version table, `bun audit` CVEs, tooling gaps
3. `03_BVA_SYSTEM_ARCHITECTURE.md` — Actual split-brain vs target architecture + all **9 system diagrams**
4. `04_BVA_DATABASE_35_LAKH_CAPACITY_AUDIT.md` — Live PG 18.6 catalog, duplicate indexes, 10k–50L storage & GCS vs PG Base64 math
5. `05_BVA_CONCURRENT_USERS_AND_LOAD_TESTING.md` — 100–100k concurrent visitor models, 35L registration & 500-scanner math, k6 staging plan
6. `06_BVA_COMPLETE_SECURITY_AND_VULNERABILITY_AUDIT.md` — OWASP/DPDP review, API surface inventory, 20-threat adversarial model
7. `07_BVA_ERROR_HANDLING_AND_FAILURE_ANALYSIS.md` — Frontend/backend/transaction/proxy failure modes & orphan-photo bug
8. `08_BVA_CLOUD_HOSTING_AND_COST_ANALYSIS.md` — Architectures A–D, 10k–35L monthly/annual USD & INR estimates, GCP calculator inputs, AMC split
9. `09_BVA_BACKUP_AND_DISASTER_RECOVERY.md` — RPO/RTO targets, all 11 disaster scenarios, PITR drill checklist
10. `10_BVA_ADMIN_AND_EVENT_SYSTEM_AUDIT.md` — `/ops` concurrency & RBAC audit, `/event/*` attendance integrity & mobile scanner audit
11. `11_BVA_FRONTEND_AND_MOBILE_PERFORMANCE.md` — Measured 4.29 MB JS + 87 MB `public/` media audit & code-splitting plan
12. `12_BVA_FUTURE_RISK_REGISTER.md` — 15-item prioritized Risk Register, 1m–5y failure timeline, Cloud Monitoring & alerting spec
13. `13_BVA_SCALABILITY_ROADMAP_TO_35_LAKH.md` — 5-stage engineering & infra roadmap from Pilot to 35 Lakh members
14. `14_BVA_PRODUCTION_READINESS_SCORECARD.md` — 20-dimension evidence-backed scorecard (`3.8/10`) & **NOT READY** verdict
15. `15_BVA_RECOMMENDED_FIXES_AND_IMPLEMENTATION_PLAN.md` — Strict Top 30 prioritized action items with effort & verification gates
16. `16_BVA_COMPLETE_AI_HANDOFF_CONTEXT.md` — This complete developer/AI handoff reference
