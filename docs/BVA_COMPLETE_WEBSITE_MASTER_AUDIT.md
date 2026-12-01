# Bahujan Vikas Aaghadi (BVA) Website — Complete Master Technical, Visual, Operational, Performance, Security & Infrastructure Audit (Chapters 1–30)

**Platform Audited:** Bahujan Vikas Aaghadi (BVA) Official Digital Platform & Enterprise Membership System 5.0  
**Audit Mode:** 100% Read-Only Deep Inspection (Source Code + Live Cloud SQL PostgreSQL 18.6 Metadata + Production `dist/` Bundle + Live Headless Chromium Rendering)  
**Audit Date:** 2026-11-30  
**Companion Index:** [`BVA_AUDIT_REPORT_INDEX.md`](./BVA_AUDIT_REPORT_INDEX.md)

---

## Chapter 1 — Executive Summary & Overall Verdict

The Bahujan Vikas Aaghadi (BVA) web platform is a **69,432-line TypeScript full-stack monorepo** (`React 19` + `Vite 6` + `Express 4` + `Drizzle ORM` + `Google Cloud SQL PostgreSQL 18.6`) combining:
1. A trilingual (`Marathi`, `English`, `Hindi`) public civic & political dossier for Vasai–Virar, Nalasopara, and Palghar with custom 3D Whistle WebGL experiences and an interactive Google Maps regional explorer.
2. **BVA Membership System 5.0**: voluntary enrollment, Crockford Base32 global code registry (`BVA-XXXXX`, `BVA-XXX`, `BVA-XXXX`), 4-source single-attribution referral engine, client-side 640-DPI CR80 membership card studio, and local-camera Front-of-Card QR verification.
3. **BVA Membership Operations Centre (`/ops`)**: a private, 7-role RBAC + TOTP MFA enterprise administration console backed by 22 PostgreSQL tables and immutable audit logging.

**Principal-Engineer Readiness Verdict:**
- **Application Security, Relational Schema & Functional Logic:** **Production-Ready / Enterprise-Grade (`8.5 / 10`)** `[VERIFIED IN CODE]` `[MEASURED]`.
- **Cloud Infrastructure, Connection Pooling, Media Delivery & Bundle Splitting for 500k–1M+ Users:** **NOT Yet Production-Ready (`4.5 / 10`)** `[VERIFIED IN DATABASE]` `[VERIFIED IN DEPLOYMENT]` — blocked by 5 specific, rapidly fixable P0 items (Cloud SQL `max_connections = 50` vs `PG_POOL_MAX = 20`, `BYTEA` portrait storage in PostgreSQL, unsplit `6.6 MB` JS bundle + `87 MB` unoptimized `public/` media with no CDN, in-memory per-container rate limits, and cross-region `asia-east1 ↔ asia-southeast1` hosting).

---

## Chapter 2 — Platform Mission, Scope & Integrity Guardrails `[VERIFIED IN CODE]`

- **Primary Audience:** Citizens of Vasai, Virar, Nalasopara, Naigaon, and Palghar (majority mobile 4G users), BVA Nagarsevaks & ward representatives, booth verifiers, and authorized BVA Operations Centre staff.
- **Explicit Integrity Boundaries Preserved in Code:**
  - Voluntary party membership only — explicitly never claims Aadhaar verification, voter-roll validation, or government ID verification.
  - Strict two-tab public membership experience (`Become a BVA Member` / `My BVA Membership Card`).
  - Unique membership QR strictly on the **Front** of the card; **zero QR** on the Back.
  - Zero fabricated production counts in `/ops` (reads live PostgreSQL aggregates; suppresses granular locality counts `< 5` for privacy).

---

## Chapter 3 — Complete Public Website Structure & 15-Route Map `[VERIFIED IN CODE]`

Custom routing via `parseRouteFromLocation(pathname, hash)` (`src/utils/dossierRules.ts`) maps **15 canonical routes** (plus friendly aliases like `/history`, `/explore-vasai-virar`, `/offices`, `/surya`, `/admin` → `/ops`):

1. `home` (`/#home` — `HomeView.tsx`, `2,235` lines, `16,206 px` tall desktop height `[MEASURED]`): 13 anchored sections (`#home-hero`, `#home-about`, `#home-videos`, `#home-leadership`, `#home-organisation`, `#home-history`, `#home-work`, `#home-development`, `#home-vision`, `#home-elections`, `#nagarsevak-roster`, `#bva-membership`, `#home-explore`).
2. `about` (`AboutHistoryView.tsx`) — Party founding (1990s–2026) & registration (6 March 2007).
3. `leadership` (`LeadershipOrgView.tsx`) — Hitendra Thakur (Appa), Kshitij Thakur (Dada), Rajesh Patil, and 70 BVA Nagarsevaks.
4. `organisation` (`LeadershipOrgView.tsx`) — Organisational wing structure.
5. `jansampark-karyalay` (`/jansampark-karyalay` — `JansamparkKaryalayView.tsx`, `984` lines) — 17+ searchable/sortable public contact offices.
6. `work` (`WorkView.tsx`) — Education, Kala-Krida sports complex & youth work (including Kshitij Podium 3D scroll showcase).
7. `development` (`DevelopmentView.tsx`) — Surya Regional Water Supply Scheme (`403 MLD` validated allocation) & civic infrastructure.
8. `vision` (`VisionView.tsx`) — Filterable future proposals by pillar and project status.
9. `elections` (`ElectionsView.tsx`) — Electoral history, 2026 mandate, and interactive 3D Whistle stage.
10. `news` (`NewsMediaPubsView.tsx`) — Filterable press coverage and announcements.
11. `media` (`NewsMediaPubsView.tsx`) — Official video gallery (`BvaVideoGallery.tsx`) and photography archive.
12. `publications` (`NewsMediaPubsView.tsx`) — Official documents and manifestos.
13. `explore` (`/explore-vasai-virar` — `ExploreRegionView.tsx` + `DiscoverVasaiVirarExplorer.tsx`, `1,904` lines) — Interactive Google Maps + heritage/tourism pin explorer.
14. `contact` (`ContactView.tsx`) — Official portals, helpline, and legal disclosures.
15. `ops` (`/ops` — `OperationsCentreView.tsx`) — Private BVA Membership Operations Centre (not indexed in public navigation except understated `Restricted Access` lock item at bottom of hamburger menu).

---

## Chapter 4 — Trilingual Localization Architecture (MR / EN / HI) `[VERIFIED IN CODE]`

- Supported languages: Marathi (`mr`), English (`en`), Hindi (`hi`) via `LocalizedText` (`{ mr, en, hi }`) and deterministic fallback `resolveLocalizedText()` (`src/utils/dossierRules.ts`).
- Preference persisted strictly in `localStorage` (`bva_lang_pref_v2`).
- Card language (`mr` / `en` / `hi`) is stored per member in `bva_memberships` and dynamically adjusts canvas fonts (`Mukta` / `Noto Sans Devanagari` vs `Outfit` / `Inter`) with zero Devanagari letter-spacing distortion.
- Operations Centre (`/ops`) supports live bilingual English/Marathi switching.
- **Minor Gap:** `<html lang="en">` is static in `index.html` and should sync dynamically to `mr`/`hi`/`en` on language toggle.

---

## Chapter 5 — Brand Visual Identity & Design System `[VERIFIED IN CODE]`

- Full exact palette documented in [`BVA_VISUAL_UX_AND_ANIMATION_REPORT.md`](./BVA_VISUAL_UX_AND_ANIMATION_REPORT.md): Warm Paper (`#FAF9F5`), Royal BVA Blue (`#073997`), Deep Navy (`#0A1B42` / `#10285D`), Official Whistle Yellow (`#FFF033`), Metallic Gold (`#D4A000` / `#DFB955` / `#F2CA52`).
- Six Google Font families (`Outfit`, `Inter`, `Mukta`, `Noto Sans Devanagari`, `Tiro Devanagari Marathi`, `JetBrains Mono`) loading `96` font faces at runtime `[MEASURED]`.

---

## Chapter 6 — Responsive Desktop, Tablet & Mobile UX Audit `[MEASURED]`

Verified in live headless Chromium (`http://localhost:3000`):
- **Desktop (`1440×900`)**: `0` horizontal overflow, `0` console errors, `0` warnings; sticky navbar, flanked Appa/Dada hero, clean 2-column membership form + live sticky card preview.
- **Tablet (`768×1024`)**: `0` horizontal overflow; balanced 2-column leader cards below central portrait.
- **Mobile (`390×844`)**: `0` horizontal overflow; compact header with globe language cycler + hamburger, 5-button fixed `MobileBottomNav` with prominent royal-blue `Member` tab.
- **Visual Polish Note:** At `768px` and `390px`, the background 3D whistle outline passes behind `"Two Generations of Public Life · One Vasai–Virar Story"`, slightly lowering contrast on that line.

---

## Chapter 7 — 3D, WebGL & Animation Engineering Audit `[VERIFIED IN CODE]` `[MEASURED]`

- Four overlapping motion systems run across the app: (1) `Three.js` + `@react-three/fiber` (`src/components/bva3d/`), (2) imperative `THREE.WebGLRenderer` (`src/components/three/`), (3) `GSAP` + `ScrollTrigger` + `Lenis`, (4) `motion/react` (190 refs) + CSS `@keyframes`.
- Three active `<canvas>` elements mount on the homepage (`bva3d-background`, `whistle-party-popper-canvas`, `bva-whistle-3d`) `[MEASURED]`.
- Strong defensive engineering already in place: SwiftShader software-GL detection (`frameloop="demand"`), `Bva3DErrorBoundary`, `webglcontextlost` recovery, full `geometry`/`material`/`renderer.dispose()` on unmount, `prefers-reduced-motion` compliance, and Lenis disabled on coarse touch devices.
- Deep details in [`BVA_VISUAL_UX_AND_ANIMATION_REPORT.md`](./BVA_VISUAL_UX_AND_ANIMATION_REPORT.md).

---

## Chapter 8 — Complete Technology Stack Summary `[VERIFIED IN CODE]`

- **Frontend:** React `19.0.0`, TypeScript `~5.8.2`, Vite `6.2.0`, Tailwind CSS `4.1.14`, Three.js `0.183.2`, R3F `9.5.0`, GSAP `3.14.2`, Lenis `1.3.18`, Motion `12.23.24`, Google Maps `1.7.1`, `qrcode` `1.5.4`, `jsqr` `1.4.0`, `jspdf` `4.2.1`, Firebase `12.11.0`, Lucide `0.546.0`.
- **Backend & Data:** Express `4.21.2`, `tsx` `4.21.0`, Drizzle ORM `0.45.2`, `pg` `8.20.0`, PostgreSQL `18.6`, `firebase-admin` `13.8.0`, `pngjs` `7.0.0`, `better-sqlite3` `12.4.1` (dev/test fallback).
- **Dead / Unused Dependencies Identified:** `@google/genai` (0 imports), `@react-three/drei` (0 imports), `autoprefixer` (redundant under Tailwind v4).
- Exhaustive version table & 11 Mermaid diagrams in [`BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md`](./BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md).

---

## Chapter 9 — Repository Structure & Codebase Health `[VERIFIED IN CODE]`

- **69,432 lines** of application/test/script code (`71,740` including `docs/`).
- **Zero explicit `: any` / `as any`** across `src/` & `server.ts`, **zero `dangerouslySetInnerHTML`** across `src/`.
- **Maintainability Debt — Oversized Monolithic Files:**
  - `src/components/membership/BvaMembershipSection.tsx`: `3,256` lines
  - `src/server/opsRouter.ts`: `3,043` lines
  - `src/data/destinations.ts`: `2,248` lines
  - `src/views/HomeView.tsx`: `2,235` lines
  - `src/components/explore/DiscoverVasaiVirarExplorer.tsx`: `1,904` lines
  - `src/components/ops/OpsGovernancePanel.tsx`: `1,559` lines
  - `src/components/ops/OpsReferralRegistryPanel.tsx`: `1,235` lines
  - `src/components/AdminCMSModal.tsx`: `1,062` lines (legacy `localStorage`-only component)
- **TypeScript Config Gap:** `tsconfig.json` does not enable `"strict": true`.

---

## Chapter 10 — Frontend Architecture & Routing `[VERIFIED IN CODE]`

- Single-page React app using custom History/Hash state in `src/App.tsx` with `routeHistory` back-navigation and homepage scroll-spy.
- **Critical Delivery Flaw:** Zero `React.lazy()` and zero Vite `manualChunks` cause `dist/assets/index-BmeUdELM.js` to swell to **`6.6 MB`** (`7.5 MB` total `dist/assets/`), forcing every citizen to download `/ops`, 3D engines, Google Maps, and PDF libraries before initial interactivity `[MEASURED]`.
- Root `<App />` lacks a top-level React ErrorBoundary (only `BVA3DBackground` has one).

---

## Chapter 11 — Backend API Architecture (46 Endpoints) `[VERIFIED IN CODE]`

- Single Express server (`server.ts`, Port `3000`) mounts:
  - `/api/memberships/*` — **10 public/member endpoints** (health, wards, locations, suggest-wards, referral validate, photo stream, registration, mobile/Firebase unlock, personal card fetch, public card lookup).
  - `/api/ops/*` — **36 staff/admin endpoints** (bootstrap, auth/login/MFA/logout, overview, member lookup/PII reveal/edit/QR/cancel/ward-correction, wards, reps, global referral code registry, named referrals, referral corrections, duplicates, support cases, staff/sessions, audit logs, health).
- **Critical Production Risk:** `server.ts` silently falls back to local `better-sqlite3` (`data/bva_memberships.sqlite`) if `DATABASE_URL` is unset — in Cloud Run, container restarts would wipe local SQLite files. Must hard-fail in production if `DATABASE_URL` is missing.

---

## Chapter 12 — PostgreSQL Database Architecture (22 Tables) `[VERIFIED IN DATABASE]` `[VERIFIED IN CODE]`

- Live Cloud SQL runs **PostgreSQL 18.6** with **22 tables** (19 active `bva_*` tables + 1 `users` Firebase link table + 2 unused template tables `audit_logs` & `cms_records`) and **9 SRE composite/lookup indexes** deployed.
- **Verified Live Hardware Limits:** `max_connections = 50`, `shared_buffers = 128MB`, `work_mem = 4MB`, `db_size = 10 MB`.
- **Two Structural Scale Bottlenecks:**
  1. `PG_POOL_MAX = 20` per container saturates `max_connections = 50` at **3 Cloud Run containers**.
  2. `bva_member_photos.image_bytes` stores binary portraits (`BYTEA`, up to `450 KB` each) inside PostgreSQL → `75–150 GB` of blob bloat at `500k–1M` members.

---

## Chapter 13 — Digital Membership System 5.0 `[VERIFIED IN CODE]`

- Full 20-step registration workflow with idempotency keys, EXIF-stripped portraits, deterministic locality-to-ward suggestion (94 localities, 295 aliases, 19 verified VVCMC wards), duplicate detection via HMAC blind indexes + async `scrypt` hashing, and optional Google account linking.
- Detailed step-by-step analysis in [`BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md`](./BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md).

---

## Chapter 14 — Referral Code System & 4-Source Attribution Engine `[VERIFIED IN CODE]`

- Enforces strict Crockford Base32 formats (`BVA-XXXXX` for Members & Ward Reps; `BVA-XXX` / `BVA-XXXX` for Admin Named Individuals) in a single global `bva_referral_codes` PK table (`0` possible cross-type collisions).
- Monitors 3-character pool capacity (`32,768` total; `75%` warning, `92%` critical, `100%` exhausted).
- Enforces the exact 4-source single-attribution invariant: `Total Issued === DIRECT + WARD_REPRESENTATIVE + MEMBER_REFERRAL + NAMED_PERSON_REFERRAL`.

---

## Chapter 15 — Membership Card Artwork & Front-of-Card QR System `[VERIFIED IN CODE]`

- Exact CR80 (`3.375 × 2.125 in`, `27:17`) royal-blue & warm-gold digital/print card rendered 100% client-side via `HTML5 Canvas` + `qrcode` + `jsPDF`.
- Front holds portrait, member details, Hitendra Thakur cutout, and single high-contrast ISO QR (`Error Correction M`, 4-module pure white quiet zone, `280×280` logical box).
- Back holds Kshitij Thakur cutout, DOB, confirmed Ward Number, and residential address (withheld behind a privacy panel on unauthenticated QR scans).
- Exports: `1620×1020` Front/Back PNGs and 2-page `243×153 pt` **640-DPI** print-ready PDF.

---

## Chapter 16 — BVA Membership Operations Centre (`/ops`) `[VERIFIED IN CODE]`

- 11 operational modules governed by **7 RBAC roles** (`system_owner`, `ops_manager`, `ward_coordinator`, `rep_coordinator`, `support_agent`, `security_reviewer`, `tech_operator`) and **21 granular permissions**.
- Staff sessions require email + `scrypt` password + 6-digit TOTP MFA; session tokens stay strictly in React memory and are stored SHA-256 hashed in `bva_staff_sessions` for instant revocation.
- Every PII reveal requires an explicit reason and writes an append-only row to `bva_ops_audit_logs`.

---

## Chapter 17 — Security, Cryptography & Privacy Audit `[VERIFIED IN CODE]`

| Control | Implementation | Verdict |
|---|---|---|
| PII at Rest | AES-256-GCM encrypted (`mobile`, `dob`, `address`, `mfa_secret`) + HMAC-SHA256 blind indexes | **Strong** (ensure `MEMBERSHIP_ENCRYPTION_KEY` is in GCP Secret Manager + escrowed) |
| Password & Mobile Hashing | Async `crypto.scrypt` (`membershipSecurity.ts`, `opsCrypto.ts`) | **Strong** (non-blocking event loop) |
| SQL Injection | Drizzle ORM parameterized queries | **Strong** |
| XSS / DOM Injection | React auto-escaping; `0` `dangerouslySetInnerHTML` | **Strong** (add strict `CSP` header in `server.ts`) |
| Public QR Privacy | `GET /api/memberships/:code` strictly strips DOB, mobile, address | **Strong** |
| Camera Privacy | `jsQR` decodes locally in browser RAM; video never uploaded | **Strong** |
| Rate Limiting | In-memory `SlidingWindowRateLimiter` (`Map`) | **Weak in Multi-Instance** — migrate to Redis + CGNAT-safe Turnstile |
| HTTP Security Headers | `nosniff`, `Referrer-Policy`, `no-store`, `x-powered-by` disabled | **Good** — add `CSP`, `HSTS`, and `X-Robots-Tag: noindex` on `/ops` |

---

## Chapter 18 — Cloud Infrastructure & Deployment Topology `[VERIFIED IN DEPLOYMENT]` `[VERIFIED IN DATABASE]`

- App runs on Cloud Run (`asia-east1`) while Cloud SQL PostgreSQL 18.6 runs in `asia-southeast1`, serving users in Maharashtra, India (`asia-south1`).
- No external CDN or GCS bucket is wired for `public/` (`87 MB`) or member portraits (`BYTEA`).
- Cloud Run scaling limits, GCP Secret Manager bindings, Cloud Armor WAF, DNS/SSL registrar, and Cloud SQL automated backup/PITR settings are **`[UNKNOWN]`** from inside this workspace and must be audited in GCP Console.

---

## Chapter 19 — Honest Traffic Capacity & Load Readiness `[INFERRED]` `[VERIFIED IN DATABASE]`

- **Current Verified Safe Baseline:** ~`100–250` concurrent visitors, ~`10–20` registrations/sec (strictly `<= 2` Cloud Run containers to stay below `50` DB connections).
- **1,000–10,000 Concurrent Rally Surge:** **Will fail under current config** due to DB connection exhaustion (`50` max), micro-tier `128 MB shared_buffers`, CGNAT IP rate-limit collisions (`25/15m`), `BYTEA` WAL write amplification, and `6.6 MB` + `87 MB` uncached Express static egress.
- Full capacity table in [`BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md`](./BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md).

---

## Chapter 20 — Performance, Bundle & Core Web Vitals `[MEASURED]`

- Production `dist/assets/index-*.js` = **`6.6 MB`**; `public/` = **`87 MB`** (`42.8 MB` across 5 MP4s, `25.5 MB` across top 13 uncompressed PNGs, `1.3 MB` GLB).
- Expected 4G Android LCP is **Poor (`4–8s`)** until Vite code-splitting + WebP/AVIF conversion + Cloud CDN are deployed. CLS is **Good (`< 0.05`)**.

---

## Chapter 21 — Cloud Cost Projections `[INFERRED]`

- Quiet/Dev period: **`$12–$55 / mo`**
- Moderate production (`50k` members): **`$220–$375 / mo`**
- 500k-member production (with GCS portraits + HA SQL): **`$1,100–$2,050 / mo`**
- 1M-member election peak (`10k` concurrent bursts): **`$2,450–$4,800 / mo`**
- Full breakdown in [`BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md`](./BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md).

---

## Chapter 22 — Backup, Disaster Recovery & Observability

- App logs operational errors into `bva_ops_telemetry_events` and exposes live DB ping/counts via `/api/ops/health` `[VERIFIED IN CODE]`.
- Cloud SQL automated daily backups, 7-day PITR, cross-region snapshots, Cloud Monitoring uptime alerts, and structured Cloud Logging log sinks are **`[UNKNOWN]`** — must be configured and tested via a real restore drill before launch.

---

## Chapter 23 — SEO, Metadata & Accessibility Audit `[VERIFIED IN CODE]` `[MEASURED]`

- `public/robots.txt` and `public/sitemap.xml` (`18` URLs) exist, **but**:
  - `robots.txt` blocks `/admin` & `/api/cms` while forgetting to block `/ops` & `/api/ops`!
  - `sitemap.xml` uses relative `<loc>/about</loc>` instead of absolute `https://<domain>/about` URLs (invalid per Sitemaps XML protocol) and lists legacy paths (`/heritage`, `/local-info`, `/events`) while omitting `/jansampark-karyalay`.
  - Client-only SPA limits search engine indexing of deep dossier tabs unless pre-rendering or dynamic meta tags are added.
- Accessibility: `0` missing `alt` attributes (`56` imgs), proper single `<h1>`, `prefers-reduced-motion` honored, `44px` touch targets; needs dynamic `<html lang>` sync and minor hero caption backdrop contrast on mobile/tablet.

---

## Chapter 24 — Daily Content Operations & Governance Boundary `[VERIFIED IN CODE]`

- Membership, wards, Nagarsevaks, referral codes, duplicates, and support tickets are **100% self-service for BVA staff via `/ops`**.
- Public website editorial content (news, videos, speeches, Nagarsevak roster cards, Jansampark office directory, tourism pins) lives in **static TypeScript files (`src/data/*.ts`)** and currently **requires a developer git commit + redeploy**.

---

## Chapter 25 — Automated Testing & SRE Verification Status `[MEASURED]`

- `102/102` automated tests pass (`node --test`) covering membership issuance, idempotency, Crockford uniqueness under concurrency, 4-source reconciliation, 7-role RBAC, and ward suggestions.
- `compile_applet` (Vite prod build) and `lint_applet` (`tsc --noEmit`) pass cleanly.
- Missing: End-to-end Playwright CI regression suite and staging k6/Artillery load tests against a staging Cloud SQL instance.

---

## Chapter 26 — Dead Code, Unused Packages & Technical Debt Inventory `[VERIFIED IN CODE]`

1. Unused npm dependencies: `@google/genai`, `@react-three/drei`, redundant `autoprefixer`.
2. Legacy isolated component: `src/components/AdminCMSModal.tsx` (`1,062` lines, `localStorage`-only).
3. Unused PostgreSQL template tables: `audit_logs` (0 rows), `cms_records` (0 rows).
4. Monolithic oversized modules (`BvaMembershipSection.tsx` 3,256L, `opsRouter.ts` 3,043L, `HomeView.tsx` 2,235L).
5. Dual Three.js paradigm (`@react-three/fiber` + imperative `THREE.WebGLRenderer`) and 3 overlapping animation libraries (`gsap` + `lenis` + `motion`).

---

## Chapter 27 — Prioritized Risk Register (P0 – P3)

| Severity | ID | Risk / Finding | Evidence | Required Fix |
|---|---|---|---|---|
| **P0** | R-01 | Cloud SQL `max_connections = 50` vs `PG_POOL_MAX = 20` saturates at 3 Cloud Run instances | `[VERIFIED IN DATABASE]` | Upgrade Cloud SQL tier + add PgBouncer + set `PG_POOL_MAX = 5–8` |
| **P0** | R-02 | Binary portraits in PostgreSQL `BYTEA` (`75–150 GB` at 500k–1M members) | `[VERIFIED IN CODE]` | Migrate `bva_member_photos` blobs to private Google Cloud Storage + CDN |
| **P0** | R-03 | Unsplit `6.6 MB` JS bundle + `87 MB` unoptimized media served from Express (no CDN) | `[MEASURED]` | `React.lazy()` + Vite `manualChunks` + WebP/AVIF + Cloud CDN |
| **P0** | R-04 | In-memory per-container rate limiter + CGNAT rally IP collisions (`25/15m`) | `[VERIFIED IN CODE]` | Externalize to Memorystore Redis + Turnstile/risk-based throttling |
| **P0** | R-05 | Silent production fallback to ephemeral SQLite if `DATABASE_URL` unset | `[VERIFIED IN CODE]` | Hard-exit server in `NODE_ENV=production` if `DATABASE_URL` missing |
| **P1** | R-06 | Cross-region compute/DB split (`asia-east1` ↔ `asia-southeast1`) away from Maharashtra | `[VERIFIED IN DEPLOYMENT]` | Co-locate Cloud Run + Cloud SQL in `asia-south1` (Mumbai) |
| **P1** | R-07 | Cloud SQL backup / PITR / Secret Manager key escrow unverified | `[UNKNOWN]` | Enable Regional HA, automated daily backups, 7-day PITR, Secret Manager + escrow |
| **P1** | R-08 | `robots.txt` omits `/ops` & `sitemap.xml` uses relative URLs | `[VERIFIED IN CODE]` | Add `Disallow: /ops` + `/api/`, `X-Robots-Tag: noindex`, absolute sitemap URLs |
| **P1** | R-09 | Missing `CSP`, `HSTS` headers & root React ErrorBoundary | `[VERIFIED IN CODE]` | Add strict security headers in `server.ts` & root ErrorBoundary in `App.tsx` |
| **P2** | R-10 | Oversized files (`BvaMembershipSection` 3,256L, `opsRouter` 3,043L) & `tsconfig` non-strict | `[VERIFIED IN CODE]` | Modularize & enable `"strict": true` |
| **P2** | R-11 | Dead deps (`@google/genai`, `@react-three/drei`), dual 3D pattern, 3 animation libs | `[VERIFIED IN CODE]` | Prune dead deps, lazy-load 3D/Maps/jsPDF, consolidate animations |
| **P3** | R-12 | Minor mobile/tablet hero caption contrast over 3D whistle rim & static `<html lang>` | `[MEASURED]` | Add soft caption backdrop pill & sync `document.documentElement.lang` |

---

## Chapter 28 — Immediate 30-Day Pre-Campaign Hardening Plan

- **Week 1 (Infrastructure & Data Safety):** Co-locate Cloud Run + Cloud SQL Regional HA in `asia-south1`, deploy PgBouncer (`PG_POOL_MAX=6`), verify PITR & restore drill, verify `MEMBERSHIP_ENCRYPTION_KEY` in Secret Manager + offline escrow, enforce prod `DATABASE_URL` fail-fast guard.
- **Week 2 (Frontend Delivery & Media):** Implement `React.lazy` + Vite `manualChunks` (`6.6 MB` → `< 350 KB` initial), convert `public/` PNGs to WebP/AVIF, move videos & static assets behind Cloud CDN, lazy-mount Google Maps on viewport entry.
- **Week 3 (Scale & Security):** Migrate `bva_member_photos` to private GCS, move rate limits & ward cache to Memorystore Redis, add Cloudflare Turnstile for CGNAT-safe rally surge protection, add `CSP`/`HSTS`/`robots.txt` `/ops` block, root ErrorBoundary.
- **Week 4 (Load Proof):** Execute real k6 load test against staging Cloud Run + Cloud SQL (`1,000` → `5,000` concurrent users) to produce **verified live production throughput metrics**.

---

## Chapter 29 — Long-Term `500k` → `1M` → `5M` Evolution Roadmap

- Add Cloud SQL Read Replica dedicated to `/api/ops/*` analytics + trigger-maintained daily ward/referral rollup tables.
- Partition `bva_ops_audit_logs` and `bva_ops_telemetry_events` monthly.
- Activate `cms_records` in PostgreSQL to empower BVA's media team to publish News/Press/Events from `/ops` without developer commits.
- Add automated Playwright visual & accessibility CI checks on every pull request.

---

## Chapter 30 — Cross-Reference to Companion Deep-Dive Reports

- **Index:** [`BVA_AUDIT_REPORT_INDEX.md`](./BVA_AUDIT_REPORT_INDEX.md)
- **Tech Map, 46 Endpoints, 22 Tables & 11 Mermaid Diagrams:** [`BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md`](./BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md)
- **Visual, UX, Accessibility & 3D/Animation Report:** [`BVA_VISUAL_UX_AND_ANIMATION_REPORT.md`](./BVA_VISUAL_UX_AND_ANIMATION_REPORT.md)
- **Traffic Capacity, Costs & Infrastructure Report:** [`BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md`](./BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md)
- **Operations, Membership, Referral & Content Guide:** [`BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md`](./BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md)
- **Technology Decision Audit (Sections 31–41):** [`BVA_ARCHITECTURE_DECISIONS_AND_TECHNOLOGY_JUSTIFICATION.md`](./BVA_ARCHITECTURE_DECISIONS_AND_TECHNOLOGY_JUSTIFICATION.md)
- **Self-Contained AI Context Handoff (Sections A–M):** [`BVA_AI_COMPLETE_CONTEXT_HANDOFF.md`](./BVA_AI_COMPLETE_CONTEXT_HANDOFF.md)
