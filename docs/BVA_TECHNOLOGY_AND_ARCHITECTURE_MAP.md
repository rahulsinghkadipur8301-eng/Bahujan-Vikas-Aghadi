# Bahujan Vikas Aaghadi (BVA) Website — Technology & Architecture Map

**Audit Scope:** Complete Technology Inventory, Repository Directory Map, Full REST API Specification (45 Endpoints), Complete PostgreSQL Schema Inventory (22 Tables), and 11 Mandatory System Architecture Mermaid Diagrams.  
**Date:** 2026-11-30 | **Status:** Read-Only Verified Technical Audit

---

## 1. Complete Technology Stack Inventory `[VERIFIED IN CODE]`

### 1.1 Runtime & Core Dependencies (`package.json`)

| Layer | Package / Technology | Installed Version | Exact Role in BVA Platform | Code References | Status |
|---|---|---:|---|---|---|
| **UI Framework** | `react` / `react-dom` | `19.0.0` | SPA component rendering across 15 routes (`12` views + modular components) | All `.tsx` files | Active |
| **Language** | `typescript` | `~5.8.2` | Type safety across frontend & backend (`strict` is **NOT** enabled in `tsconfig.json`) | Entire codebase | Active |
| **Build Tool** | `vite` + `@vitejs/plugin-react` | `6.2.0` / `5.0.4` | Dev middleware mounted inside Express (`server.ts`) + production static bundler | `vite.config.ts`, `server.ts` | Active |
| **Styling** | `tailwindcss` + `@tailwindcss/vite` | `4.1.14` | Utility-first CSS v4 styling + custom design tokens in `src/index.css` | `src/index.css`, all views | Active |
| **Icons** | `lucide-react` | `0.546.0` | Crisp stroke icons across nav, forms, dossier cards, Operations Centre | `3.7 MB` unminified dev dep | Active |
| **3D / WebGL** | `three` + `@types/three` | `0.183.2` / `0.183.1` | Procedural BVA Whistle geometry, persistent background 3D scene, 3D maps, emblem | `src/components/bva3d/*`, `src/components/three/*` (63 refs) | Active |
| **3D React Wrapper** | `@react-three/fiber` | `9.5.0` | Declarative React Canvas host for `BVA3DBackground.tsx` | `BVA3DBackground.tsx` + 3 children (4 refs) | Active |
| **3D Helpers** | `@react-three/drei` | `10.7.7` | **UNUSED** — 0 imports anywhere in `src/` | 0 refs | **Dead Dep** |
| **Scroll Animation** | `gsap` | `3.14.2` | Route fade-in, `ScrollTrigger` reveals, Kshitij Podium 3D scroll parallax, divider draw | `useCinematicRouteAndScroll.ts`, `KshitijPodium3DShowcase.tsx`, `NagarsevakDirectory.tsx` (31 refs) | Active |
| **Smooth Scroll** | `lenis` | `1.3.18` | Desktop inertia smooth scrolling synced to GSAP ticker (disabled on touch/reduced motion) | `src/App.tsx` (28 refs) | Active |
| **UI Motion** | `motion` (`motion/react`) | `12.23.24` | Modals, mobile menu drawers, tab transitions, hover/reveal states | `Navbar.tsx`, `BvaMembershipSection.tsx`, views (190 refs) | Active |
| **Maps** | `@vis.gl/react-google-maps` | `1.7.1` | Interactive Vasai–Virar tourism & locality map (`DiscoverVasaiVirarExplorer.tsx`) | `DiscoverVasaiVirarExplorer.tsx` (3 refs) | Active |
| **QR Generation** | `qrcode` + `@types/qrcode` | `1.5.4` / `1.5.7` | Front-of-card deterministic ISO QR matrix generation (Error Correction Level `M`) | `membershipCardCanvas.ts`, `MembershipCardPreview.tsx` (6 refs) | Active |
| **QR Decoding** | `jsqr` | `1.4.0` | Client-side camera frame & uploaded photo QR scanning (zero video upload) | `BvaQrScannerPanel.tsx` (2 refs) | Active |
| **PDF Export** | `jspdf` | `4.2.1` | Exact CR80 (`243×153 pt`, 2-page front+back at 640 DPI) print-ready PDF export | `membershipCardCanvas.ts` (1 ref) | Active |
| **Server Framework** | `express` + `@types/express` | `4.21.2` / `4.17.21` | Monolithic Node.js API server + Vite dev middleware + production static SPA server | `server.ts`, `src/server/opsRouter.ts` | Active |
| **TS Server Runner** | `tsx` | `4.21.0` | Runs `server.ts` directly in dev & SRE scripts (`"dev": "tsx server.ts"`) | `package.json` | Active |
| **PostgreSQL Driver** | `pg` + `@types/pg` | `8.20.0` / `8.20.0` | Lazy connection pool (`PG_POOL_MAX=20`, SSL support) to Cloud SQL PostgreSQL 18.6 | `src/db/index.ts`, `postgresMembershipStore.ts`, `opsRouter.ts` | Active |
| **ORM & Migrations** | `drizzle-orm` + `drizzle-kit` | `0.45.2` / `0.31.10` | Type-safe PostgreSQL schema (`src/db/schema.ts`), queries, transactions, schema push | `src/db/schema.ts`, `src/db/drizzle.config.ts` | Active |
| **SQLite Fallback** | `better-sqlite3` | `12.4.1` | Local dev/test fallback store (`MembershipStore`) & 500k synthetic benchmark harness | `src/server/membershipStore.ts`, `scripts/sre/*` | Active (Fallback/Test) |
| **Auth (Member Optional)** | `firebase` + `firebase-admin` | `12.11.0` / `13.8.0` | Optional Google Sign-In linking for members (`signInWithPopup` + server `verifyIdToken`) | `src/lib/firebase.ts`, `src/lib/firebase-admin.ts`, `src/middleware/auth.ts` | Active (Optional) |
| **Image Sanitization** | `pngjs` + `@types/pngjs` | `7.0.0` / `6.0.5` | Binary PNG inspection/sanitization helpers & card asset processing | `src/server/photoSanitizer.ts` | Active |
| **AI SDK** | `@google/genai` | `1.29.0` | **UNUSED** — 0 imports anywhere in `src/` or `server.ts` | 0 refs | **Dead Dep** |
| **CSS Prefixing** | `autoprefixer` | `10.4.21` | Redundant alongside Tailwind CSS v4 (`@tailwindcss/vite`) | 0 direct refs | **Redundant** |
| **Env Loading** | `dotenv` | `17.2.3` | Loads `.env` at server startup (`import 'dotenv/config'`) | `server.ts`, `src/db/index.ts` | Active |

### 1.2 Production Build Artifacts (`dist/assets/`) `[MEASURED]` `[VERIFIED IN DEPLOYMENT]`

| File | Size | Notes |
|---|---:|---|
| `dist/assets/index-BmeUdELM.js` | **6.6 MB** (`6,920+ KB`) | **Monolithic unsplit bundle** — includes ALL 15 routes, `/ops` admin console, Three.js, R3F, GSAP, Lenis, Motion, jsPDF, jsQR, Firebase client, Google Maps, and `578 KB` of TypeScript data files |
| `dist/assets/html2canvas-wNiQJVnH.js` | **325 KB** | Lazy dynamic import internal to `jspdf` |
| `dist/assets/index.es-wFKb8kqc.js` | **313 KB** | Secondary dynamic chunk |
| `dist/assets/index-CrPWCTqq.css` | **211 KB** | Compiled Tailwind CSS v4 + `src/index.css` |
| `dist/assets/purify.es-D9UlYWab.js` | **86 KB** | DOMPurify chunk pulled by `jspdf` |
| **Total `dist/assets/`** | **7.5 MB** | Exceeds mobile JS budget (`< 350 KB` gzipped target) by >4× |

---

## 2. Complete Repository Structure & Codebase Map `[VERIFIED IN CODE]`

Total repository code size: **~69,432 lines** across `src/`, `server.ts`, and `scripts/` (plus `docs/` = **~71,740 lines** total).

| Directory | File Count | Total Lines | Primary Responsibility | Key Dependencies / Notable Debt |
|---|---:|---:|---|---|
| `/` (root) | 12 config/entry | ~850 | `server.ts` (615L), `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `metadata.json` | `tsconfig.json` lacks `"strict": true`; `vite.config.ts` lacks `manualChunks` |
| `src/views/` | 12 | 6,080 | Page-level views (`HomeView.tsx` 2,235L, `JansamparkKaryalayView.tsx` 984L, `OperationsCentreView.tsx` 436L, etc.) | `HomeView.tsx` is oversized; all views eagerly imported in `src/App.tsx` |
| `src/components/` (root) | 36 | 10,594 | Shared chrome (`Navbar.tsx`, `Footer.tsx`, `MobileBottomNav.tsx`, `HeroSection.tsx`, `KshitijPodium3DShowcase.tsx`, `AdminCMSModal.tsx` 1,062L) | `AdminCMSModal.tsx` is a legacy `localStorage`-only CMS modal (dead/isolated from PostgreSQL) |
| `src/components/bva3d/` | 13 | 2,938 | Persistent R3F background canvas (`BVA3DBackground.tsx`, `ScrollCameraController.tsx` 23KB, `Marathi3DTypography.tsx` 17KB, ribbons, particles, wireframes) | High complexity; cleanly detects SwiftShader software GL and falls back to `frameloop="demand"` |
| `src/components/three/` | 7 | 3,554 | Imperative `THREE.WebGLRenderer` components (`Whistle3DCanvas.tsx` 1,048L, `VasaiVirar3DExplorer.tsx` 673L, `VasaiVirarMap3D.tsx`, `Whistle3DEmblem.tsx`, `SuryaWater3D.tsx`, `bvaWhistleGeometry.ts`) | **Dual 3D pattern**: mixes React Three Fiber (`bva3d/`) with imperative `new THREE.WebGLRenderer` (`three/`) |
| `src/components/membership/` | 3 | 4,937 | `BvaMembershipSection.tsx` (**3,256L**!), `MembershipCardPreview.tsx` (1,098L), `BvaQrScannerPanel.tsx` (583L) | `BvaMembershipSection.tsx` is the single largest file in the repository — needs decomposition into sub-components |
| `src/components/ops/` | 7 | 4,984 | Operations Centre UI panels (`OpsGovernancePanel.tsx` 1,559L, `OpsReferralRegistryPanel.tsx` 1,235L, `OpsMembersPanel.tsx` 738L, `OpsWardsAndRepsPanel.tsx`, `OpsAuthGate.tsx`, `OpsOverviewPanel.tsx`, `opsApi.ts`) | Eagerly bundled into public visitor JS despite being restricted `/ops` staff-only UI |
| `src/components/explore/` | 1 | 1,904 | `DiscoverVasaiVirarExplorer.tsx` — interactive Google Map + curated Vasai–Virar tourism/heritage explorer | Uses `localStorage` for user favorites |
| `src/components/leadership/` | 3 | 976 | `NagarsevakDirectory.tsx`, `NagarsevakDataView.tsx`, leader dossier components | Syncs `ScrollTrigger.refresh()` on list filter changes |
| `src/data/` (+ `dossier/`) | 15+ | 8,119+ | Hardcoded trilingual (MR/EN/HI) editorial, destination (`destinations.ts` 2,248L), archive, election, office, and Nagarsevak datasets (`578 KB` source) | **All editorial content requires a developer git commit + redeploy to edit** |
| `src/server/` | 11 | 7,238 | `opsRouter.ts` (**3,043L**!), `postgresMembershipStore.ts` (1,026L), `membershipStore.ts`, `membershipSecurity.ts`, `opsCrypto.ts`, `opsRbac.ts`, `photoSanitizer.ts`, `wardSeed.ts`, + 3 test files | `opsRouter.ts` should be split into domain routers (`auth`, `members`, `referrals`, `governance`) |
| `src/db/` | 4 | 652 | `schema.ts` (22 tables + indexes), `index.ts` (lazy `pg.Pool` + Drizzle), `users.ts`, `drizzle.config.ts` | Clean relational schema; `PG_POOL_MAX=20` must be coordinated with Cloud SQL `max_connections=50` |
| `src/utils/` | 36 | 8,423 | Pure rules (`membershipRules.ts` 931L, `membershipCardCanvas.ts` 650L, `dossierRules.ts` 394L, `wardSuggestionRules.ts`, `motionRules.ts`, `bvaWhistleFlowMath.ts`, etc.) + unit tests | Strong functional separation of pure logic from React UI |
| `src/hooks/` | 1 | 216 | `useCinematicRouteAndScroll.ts` — GSAP route fade + batched `ScrollTrigger` reveals + parallax | Sticky-safe guardrails implemented |
| `src/lib/` & `src/middleware/` | 3 | 100 | Firebase client (`firebase.ts`), Firebase Admin (`firebase-admin.ts`), Bearer auth middleware (`auth.ts`) | Clean, minimal footprint |
| `scripts/sre/` | 3 | 1,201 | Synthetic 500k dataset generator (`generate-synthetic-dataset.ts` 878L) & SRE benchmark/verification harnesses | Executed cleanly for SRE testing |
| `public/` | Static media | **87 MB** | Videos (`42.8 MB` across 5 MP4s), uncompressed PNGs (`>30 MB`), 3D GLB (`1.3 MB`), `robots.txt`, `sitemap.xml` | Zero WebP/AVIF conversion; heavy PNGs up to `4.0 MB` each |

---

## 3. Complete REST API Endpoint Inventory (45 Endpoints) `[VERIFIED IN CODE]`

### 3.1 Public & Member Endpoints (`/api/memberships/*` — `server.ts`, 10 Endpoints)

| # | Method | Path | Auth / Protection | Payload Limit | Rate Limit (In-Memory) | Purpose |
|---|---|---|---|---|---|---|
| 1 | `GET` | `/api/memberships/health` | Public | — | None | Reports backend DB + `PUBLIC_SITE_ORIGIN` readiness (`200` / `503`) |
| 2 | `GET` | `/api/memberships/wards` | Public (`Cache-Control: public, max-age=300`) | — | None | Returns verified municipal ward directory (`bva_wards`, 60s server cache) |
| 3 | `GET` | `/api/memberships/locations` | Public (`Cache-Control: public, max-age=300`) | — | None | Returns normalized Jurisdictions → Towns → Localities → Aliases → Wards bundle |
| 4 | `POST` | `/api/memberships/suggest-wards` | Public | `16 KB` | None | Deterministic ward suggestion from locality/address/PIN (applicant must confirm) |
| 5 | `GET` | `/api/memberships/referrals/validate` | Public (non-PII only) | — | `120 / 5m` per IP | Validates `BVA-XXXXX` / `BVA-XXX` / `BVA-XXXX` / legacy referral code without leaking PII |
| 6 | `GET` | `/api/memberships/photos/:objectKey` | Public UUID key (`PHOTO_OBJECT_KEY_REGEX`, `CORP: same-origin`) | — | None | Streams EXIF-stripped member portrait from `bva_member_photos` with `ETag` & `private, max-age=3600` |
| 7 | `POST` | `/api/memberships` | Public + `optionalAuth` (Firebase) + `Idempotency-Key` | `1 MB` | `25 / 15m` per IP | Atomic membership registration, Crockford code issuance, referral attribution, photo sanitization; returns card + short-lived `bva_pat_*` token |
| 8 | `POST` | `/api/memberships/:code/unlock` | Member verification (registered mobile OR linked Firebase UID) | `16 KB` | `12 / 15m` per IP+code | Unlocks full personal card (DOB, address, PIN) + issues short-lived `bva_pat_*` token |
| 9 | `GET` | `/api/memberships/:code/personal` | Bearer `bva_pat_*` OR linked Firebase Bearer token | — | `120 / 5m` per IP | Fetches full personal record (including reverse-of-card DOB & residential address) |
| 10 | `GET` | `/api/memberships/:code` | Public exact-code read-only | — | `120 / 5m` per IP | Fetches public front-of-card record ONLY (never returns DOB, mobile, or address) |

### 3.2 Operations Centre Endpoints (`/api/ops/*` — `src/server/opsRouter.ts`, 35 Endpoints)

| # | Method | Path | Required Permission / Auth | Purpose |
|---|---|---|---|---|
| 11 | `GET` | `/api/ops/bootstrap-status` | Public (returns boolean only) | Checks if initial `system_owner` has been claimed |
| 12 | `POST` | `/api/ops/auth/claim-owner` | Public (one-time bootstrap + `OPS_BOOTSTRAP_SECRET`) | Claims initial `system_owner` account & generates TOTP MFA secret |
| 13 | `POST` | `/api/ops/auth/login` | Public (rate-limited + lockout) | Verifies staff email + `scrypt` password; returns `mfaChallengeToken` |
| 14 | `POST` | `/api/ops/auth/verify-mfa` | `mfaChallengeToken` + 6-digit TOTP | Completes MFA; creates `bva_staff_sessions` row & returns opaque Bearer session token |
| 15 | `GET` | `/api/ops/auth/me` | `requireVerifiedStaff` | Returns active staff profile, role, and permission set |
| 16 | `POST` | `/api/ops/auth/logout` | Staff Bearer token | Revokes current session in `bva_staff_sessions` |
| 17 | `GET` | `/api/ops/overview` | `overview:read` | Single-pass aggregate KPIs, 4-source enrollment reconciliation, privacy-suppressed (`<5`) locality counts |
| 18 | `GET` | `/api/ops/members/lookup` | `members:lookup` | Exact-code or controlled operational member lookup (PII masked by default) |
| 19 | `POST` | `/api/ops/members/:code/reveal-pii` | `members:reveal_pii` | Decrypts & reveals member mobile/DOB/address with mandatory reason + immutable audit log entry |
| 20 | `PATCH` | `/api/ops/members/:code/details` | `members:edit_details` | Audited correction of member name, language, address, locality, or station/town |
| 21 | `POST` | `/api/ops/members/:code/qr-action` | `members:card_qr_ops` | Reissues QR / records card verification / regenerates replacement card token |
| 22 | `POST` | `/api/ops/members/:code/cancel` | `members:cancel` | Cancels or revokes membership status (`active` → `cancelled`/`revoked`) with reason & audit log |
| 23 | `POST` | `/api/ops/members/:code/correct-ward` | `wards:correct_member_ward` | Updates member's confirmed ward & inserts immutable row in `bva_ward_corrections` |
| 24 | `GET` | `/api/ops/wards` | `wards:read` | Lists official wards with live aggregate member counts & verification metadata |
| 25 | `POST` | `/api/ops/wards` | `wards:manage` | Creates/updates official municipal ward directory records |
| 26 | `GET` | `/api/ops/representatives` | `reps:read` | Lists Nagarsevak & authorized ward representatives with assigned `BVA-XXXXX` codes |
| 27 | `POST` | `/api/ops/representatives` | `reps:manage` | Assigns a new ward representative + globally unique `BVA-XXXXX` code |
| 28 | `PATCH` | `/api/ops/representatives/:repId/status` | `reps:manage` | Activates/deactivates/updates representative tenure & status |
| 29 | `GET` | `/api/ops/referral-codes` | `referrals:read` | Paginated global referral code registry (`MEMBER`, `WARD_REPRESENTATIVE`, `NAMED_PERSON`) + 3-char capacity gauge |
| 30 | `GET` | `/api/ops/referral-codes/:code` | `referrals:read` | Detailed attribution & history inspect for a single code |
| 31 | `POST` | `/api/ops/named-referrals` | `referrals:manage` | Issues admin-created named-person code (`BVA-XXX` or `BVA-XXXX`) with capacity enforcement |
| 32 | `PATCH` | `/api/ops/referral-codes/:code/status` | `referrals:manage` | Activates, pauses, or revokes a referral code |
| 33 | `POST` | `/api/ops/referral-codes/:code/replace` | `referrals:manage` | Atomically supersedes an active code with a new code while preserving historical attribution |
| 34 | `GET` | `/api/ops/referrals` | `referrals:read` | Lists referral attribution records & 4-source reconciliation totals |
| 35 | `PATCH` | `/api/ops/referrals/:id/correct` | `referrals:manage` | Audited manual correction of a referral attribution record |
| 36 | `GET` | `/api/ops/duplicates` | `duplicates:read` | Lists flagged potential duplicate enrollment cases |
| 37 | `PATCH` | `/api/ops/duplicates/:caseNumber` | `duplicates:resolve` | Resolves duplicate case (`distinct_confirmed`, `clarification_requested`, `duplicate_resolved`) |
| 38 | `GET` | `/api/ops/support-cases` | `support:read` | Lists member support cases (10 structured categories) |
| 39 | `POST` | `/api/ops/support-cases` | `support:manage` | Creates a new member support ticket |
| 40 | `PATCH` | `/api/ops/support-cases/:caseNumber` | `support:manage` | Updates support case status/resolution notes |
| 41 | `GET` | `/api/ops/staff` | `staff:read` | Lists staff accounts, roles, MFA status, and active sessions |
| 42 | `POST` | `/api/ops/staff` | `staff:manage` | Provisions a new staff account with role & initial credentials |
| 43 | `PATCH` | `/api/ops/staff/:id` | `staff:manage` | Updates staff role, active status, or resets MFA/lockout |
| 44 | `POST` | `/api/ops/staff/sessions/:sessionId/revoke` | `staff:manage` | Immediately terminates a specific staff session |
| 45 | `GET` | `/api/ops/audit-logs` & `/api/ops/health` | `audit:read` / `health:read` | `audit-logs`: streams immutable append-only audit trail; `health`: live DB latency, row counts, telemetry errors |

*(Note: `/api/ops/audit-logs` and `/api/ops/health` are separate endpoints — lines 2913 and 2937 of `src/server/opsRouter.ts`, bringing the exact total to **46 endpoints**: 10 public/membership + 36 ops endpoints.)*

---

## 4. Complete PostgreSQL Database Schema Inventory (22 Tables) `[VERIFIED IN DATABASE]` `[VERIFIED IN CODE]`

**Live Engine:** `PostgreSQL 18.6 on x86_64-pc-linux-gnu` | `max_connections = 50` | `shared_buffers = 128MB` | `work_mem = 4MB` | Live DB size: `10 MB` (staging/development state).

| # | Table Name | Domain | Live Rows | Key Columns / Indexes | Purpose |
|---|---|---|---:|---|---|
| 1 | `users` | Auth / Legacy | 0 | `id` (PK), `firebase_uid` (UQ), `email` | Stores optional Firebase Google-linked users |
| 2 | `audit_logs` | Legacy | 0 | `id` (PK), `user_id`, `action` | Platform template audit table (superseded by `bva_ops_audit_logs`) |
| 3 | `cms_records` | Legacy | 0 | `id` (PK), `slug`, `payload` | Unused template CMS table (website content is static TS files) |
| 4 | `bva_municipal_jurisdictions` | Location Ref | 1 | `id` (PK: `'VVCMC'`) | Top-level municipal jurisdiction registry |
| 5 | `bva_towns_stations` | Location Ref | 4 | `id` (PK), `jurisdiction_id` (FK) | 4 primary stations/towns (Vasai, Virar, Nalasopara, Naigaon) |
| 6 | `bva_localities` | Location Ref | 94 | `id` (PK), `town_id` (FK), `pin_code` | Canonical Vasai–Virar neighborhoods & localities |
| 7 | `bva_locality_aliases` | Location Ref | 295 | `id` (PK), `locality_id` (FK), `alias_text` | Multilingual/colloquial spelling aliases for ward matching |
| 8 | `bva_ward_locality_relations` | Location Ref | 168 | `ward_id`, `locality_id`, `confidence` | Many-to-many mapping for deterministic ward suggestion |
| 9 | `bva_wards` | Location Ref | 19 | `id` (PK), `ward_number`, `jurisdiction_id` | Official verified VVCMC municipal ward directory |
| 10 | `bva_memberships` | Core Membership | 1 (288 KB) | `membership_code` (PK/UQ), `mobile_blind_index` (IDX), `identity_hash` (IDX), `idempotency_key` (UQ), `residential_ward_id` (IDX), `primary_enrollment_source` (IDX), `record_status`, `issued_at` (IDX), encrypted PII columns (`*_enc`) | Primary authoritative member record store (AES-256-GCM encrypted DOB, mobile, address) |
| 11 | `bva_member_photos` | Core Media | 1 (128 KB) | `object_key` (PK/UQ), `membership_code` (FK), `image_bytes` (`BYTEA`), `sha256`, `mime_type` | **PostgreSQL-stored binary member portraits** (EXIF-stripped; max `450 KB` each) |
| 12 | `bva_referral_codes` | Referral Engine | 1 (144 KB) | `code` (PK/UQ), `owner_type`, `code_format`, `status` (IDX), `owner_member_code`, `owner_representative_id`, `owner_named_person_id`, `superseded_by_code` | Single global namespace guaranteeing zero cross-type collisions across `BVA-XXXXX`, `BVA-XXX`, `BVA-XXXX` |
| 13 | `bva_referral_records` | Referral Engine | 0 | `id` (PK), `referred_member_code` (UQ), `referral_code` (IDX), `source_category`, `status` (IDX) | Immutable attribution link from each referred member to exactly one referral code |
| 14 | `bva_representatives` | Representatives | 0 | `id` (PK), `ward_id` (FK), `referral_code` (UQ), `role`, `status`, `effective_from`, `effective_to` | Elected Nagarsevaks & authorized ward representatives |
| 15 | `bva_named_referral_owners` | Named Referrals | 0 | `id` (PK), `full_name`, `role_title`, `active_code`, `status` | Admin-created named individuals holding `BVA-XXX` / `BVA-XXXX` codes |
| 16 | `bva_ward_corrections` | Governance | 0 | `id` (PK), `membership_code`, `previous_ward_id`, `new_ward_id`, `actor_staff_id`, `reason` | Append-only history of audited ward reassignments |
| 17 | `bva_duplicate_cases` | Governance | 0 | `case_number` (PK), `primary_member_code`, `flagged_member_code`, `status` (IDX) | Potential duplicate registration review queue |
| 18 | `bva_support_cases` | Support | 0 | `case_number` (PK), `membership_code`, `category`, `status` (IDX), `assigned_staff_id` | Member assistance & correction ticketing system |
| 19 | `bva_staff_accounts` | Ops Auth | 1 | `id` (PK), `email` (UQ), `password_hash` (`scrypt`), `role`, `mfa_secret_enc`, `failed_attempts`, `locked_until` | Staff credentials, RBAC role, encrypted TOTP secret, lockout counters |
| 20 | `bva_staff_sessions` | Ops Auth | 2 | `id` (PK), `staff_id` (FK), `token_hash` (UQ), `expires_at`, `revoked_at` | Active staff session tokens (SHA-256 hashed at rest; never plaintext) |
| 21 | `bva_ops_audit_logs` | Ops Governance | 2 | `id` (PK), `actor_staff_id`, `action` (IDX), `target_type`, `target_id`, `reason`, `created_at` (IDX) | Append-only operational audit trail covering every PII reveal & mutation |
| 22 | `bva_ops_telemetry_events` | Ops Health | 0 | `id` (PK), `route`, `status_code`, `error_code`, `created_at` (IDX) | Server-side error telemetry backing `/api/ops/health` |

---

## 5. System Architecture Diagrams (11 Required Mermaid Diagrams)

### Diagram 1 — High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Mobile 4G / Desktop / Tablet)"]
        PUB["Public Visitor & Member Browser\nReact 19 SPA + Three.js/R3F + GSAP + jsQR + jsPDF"]
        OPS["Authorized Staff Browser\n/ops BVA Membership Operations Centre"]
    end

    subgraph Edge["Google Cloud Run / HTTPS Edge"]
        SRV["Express 4 Monolith (server.ts, Port 3000)\nStatic Dist Assets + /api/memberships/* + /api/ops/*"]
        RL["In-Memory SlidingWindowRateLimiter\n(Per-Container RAM Map)"]
        CRYPTO["Security & Crypto Layer\nAES-256-GCM + Async scrypt + HMAC Blind Index + TOTP MFA"]
        CACHE["Ward & Location Cache\n(60s In-Memory TTL)"]
    end

    subgraph Data["Data & External Services"]
        PG[("Google Cloud SQL\nPostgreSQL 18.6\n22 Tables incl. BYTEA Photos\nmax_connections=50")]
        FB["Firebase Authentication\n(Optional Google Member Link)"]
        GM["Google Maps JS API\n(Vasai-Virar Explorer)"]
        GF["Google Fonts CDN\n(Inter, Outfit, Mukta, Devanagari)"]
    end

    PUB -->|HTTPS SPA + API| SRV
    OPS -->|HTTPS Bearer + TOTP MFA| SRV
    SRV --> RL
    SRV --> CRYPTO
    SRV --> CACHE
    SRV -->|pg.Pool max=20 SSL| PG
    PUB -.->|Optional Popup Sign-In| FB
    SRV -.->|firebase-admin verifyIdToken| FB
    PUB -.->|Map Tiles & Pins| GM
    PUB -.->|Webfonts| GF
```

### Diagram 2 — Frontend Component & Routing Hierarchy

```mermaid
flowchart TD
    ROOT["src/main.tsx → src/App.tsx\nCustom History/Hash Router (parseRouteFromLocation)\nLenis Smooth Scroll + useCinematicRouteAndScroll (GSAP)"]
    BG["BVA3DBackground.tsx\nPersistent z-[1] R3F Canvas\n(Whistle, Marathi3DTypography, Ribbons, Particles)"]
    NAV["Navbar.tsx (Sticky Top) +\nMobileBottomNav.tsx (Fixed Bottom < md)"]
    FOOTER["Footer.tsx"]

    ROOT --> BG
    ROOT --> NAV
    ROOT --> MAIN["<main> Route Switch (15 Routes — Eagerly Imported)"]
    ROOT --> FOOTER

    MAIN --> HOME["HomeView.tsx (2,235L)\n13 Sections: Hero, About, Videos, Leadership,\nOrganisation, History, Work (Kshitij Podium 3D),\nDevelopment (Surya), Vision, Elections (Whistle3DCanvas),\nNagarsevak Roster, Membership, Explore"]
    MAIN --> SUBS["13 Public Dossier Views\nAboutHistoryView, LeadershipOrgView, JansamparkKaryalayView,\nWorkView, DevelopmentView, VisionView, ElectionsView,\nNewsMediaPubsView, ExploreRegionView, ContactView"]
    MAIN --> OPSV["OperationsCentreView.tsx (/ops)\nOpsAuthGate → 11 RBAC Panels\n(Overview, Records, Cards/QR, Wards, Reps,\nGlobal Codes, Referrals, Duplicates, Support, Staff/Audit, Health)"]

    HOME --> MEM["BvaMembershipSection.tsx (3,256L)\nTab 1: Become a BVA Member\nTab 2: My BVA Membership Card"]
    MEM --> CARD["MembershipCardPreview.tsx (1,098L)\n3D Flip Viewer + Canvas PNG/PDF Export"]
    MEM --> SCAN["BvaQrScannerPanel.tsx (583L)\nLive Camera + Photo Upload jsQR Decoder"]
```

### Diagram 3 — Backend Request Processing Lifecycle

```mermaid
sequenceDiagram
    participant C as Client Browser
    participant EX as Express App (server.ts)
    participant SEC as Security Headers & Body Parser
    participant RL as SlidingWindowRateLimiter
    participant AUTH as optionalAuth / requireVerifiedStaff + RBAC
    participant SVC as PostgresMembershipStore / opsRouter
    participant DB as Cloud SQL PostgreSQL 18.6

    C->>EX: HTTP Request (/api/memberships/* or /api/ops/*)
    EX->>SEC: Strip x-powered-by, set nosniff / no-store / Referrer-Policy, parse JSON (8KB-1MB)
    SEC->>RL: Check sliding-window IP / IP+code / email bucket
    alt Rate limit exceeded
        RL-->>C: 429 Too Many Requests + Retry-After
    end
    RL->>AUTH: Verify optional Firebase JWT OR Staff Session Token Hash + Role Permission
    alt Unauthorized or Forbidden
        AUTH-->>C: 401 Unauthorized / 403 Forbidden
    end
    AUTH->>SVC: Execute validated business logic (Zod/strict rules + AES-GCM + async scrypt)
    SVC->>DB: Parameterized Drizzle SQL / Serializable Transaction
    DB-->>SVC: Row(s) or Constraint Result
    SVC-->>C: Clean JSON Response (Public-safe or Audit-logged PII)
```

### Diagram 4 — Database Entity-Relationship Diagram (Core Tables)

```mermaid
erDiagram
    bva_municipal_jurisdictions ||--o{ bva_towns_stations : contains
    bva_towns_stations ||--o{ bva_localities : contains
    bva_localities ||--o{ bva_locality_aliases : has_aliases
    bva_localities ||--o{ bva_ward_locality_relations : maps_to
    bva_wards ||--o{ bva_ward_locality_relations : maps_from

    bva_wards ||--o{ bva_memberships : residential_ward
    bva_wards ||--o{ bva_representatives : assigned_ward

    bva_memberships ||--|| bva_member_photos : stores_portrait
    bva_memberships ||--|| bva_referral_codes : owns_member_code
    bva_memberships ||--o| bva_referral_records : referred_via
    bva_referral_codes ||--o{ bva_referral_records : attributes_join

    bva_representatives ||--|| bva_referral_codes : owns_rep_code
    bva_named_referral_owners ||--o{ bva_referral_codes : owns_named_code

    bva_memberships ||--o{ bva_ward_corrections : ward_history
    bva_memberships ||--o{ bva_duplicate_cases : duplicate_flags
    bva_memberships ||--o{ bva_support_cases : support_tickets

    bva_staff_accounts ||--o{ bva_staff_sessions : active_sessions
    bva_staff_accounts ||--o{ bva_ops_audit_logs : writes_audit
```

### Diagram 5 — Membership Registration Sequence

```mermaid
sequenceDiagram
    actor M as Citizen / Applicant
    participant UI as BvaMembershipSection.tsx
    participant API as POST /api/memberships
    participant SAN as photoSanitizer + membershipSecurity
    participant PG as PostgreSQL Transaction

    M->>UI: Upload portrait, enter Name, Mobile, DOB, Town/Locality, Ward, Address, Optional Referral Code, Consents
    UI->>API: POST /api/memberships + Idempotency-Key header
    API->>API: Validate fields, consents, IP rate limit (25/15m)
    API->>SAN: Strip EXIF & re-encode photo (<=450KB), compute HMAC blind index + async scrypt hashes, AES-256-GCM encrypt PII
    API->>PG: BEGIN TRANSACTION
    PG->>PG: Check idempotency_key (return existing if replay)
    PG->>PG: Check mobile_blind_index / identity duplicate guard (reject or flag)
    PG->>PG: Validate confirmed ward & optional referral_code (classify 1 of 4 sources)
    PG->>PG: Allocate globally unique Crockford BVA-XXXXX (retry on collision)
    PG->>PG: INSERT bva_referral_codes (owner_type=MEMBER)
    PG->>PG: INSERT bva_memberships + bva_member_photos
    PG->>PG: If referred: INSERT bva_referral_records
    PG-->>API: COMMIT
    API-->>UI: 201 Created { record (personal), personalAccessToken (bva_pat_*) }
    UI-->>M: Render Saved Digital Card (Front QR + Back Details) + PNG/PDF Export
```

### Diagram 6 — Referral Attribution Flow (4-Source Single-Attribution Invariant)

```mermaid
flowchart TD
    START["New Membership Submission\n(Optional referralCode)"] --> HAS{"Referral Code\nProvided?"}
    HAS -->|No| DIRECT["primary_enrollment_source = DIRECT\nNo bva_referral_records row"]
    HAS -->|Yes| NORM["Normalize & Match Format\nBVA-XXXXX | BVA-XXX | BVA-XXXX | Legacy"]
    NORM --> LOOKUP["Query bva_referral_codes\nWHERE code = normalized AND status = 'active'"]
    LOOKUP -->|Not Found / Inactive| REJECT["Return 400 INVALID_REFERRAL_CODE\n(Zero PII leaked)"]
    LOOKUP -->|Active Found| TYPE{"owner_type?"}
    TYPE -->|WARD_REPRESENTATIVE| REP["primary_enrollment_source = WARD_REPRESENTATIVE\nInsert bva_referral_records\n(Credit Nagarsevak/Rep + Ward)"]
    TYPE -->|MEMBER| MEM["primary_enrollment_source = MEMBER_REFERRAL\nInsert bva_referral_records\n(Credit Referring Member)"]
    TYPE -->|NAMED_PERSON| NAMED["primary_enrollment_source = NAMED_PERSON_REFERRAL\nInsert bva_referral_records\n(Credit Named Individual)"]
    DIRECT --> RECON["Reconciliation Invariant Enforced:\nTotal Issued === DIRECT + WARD_REPRESENTATIVE +\nMEMBER_REFERRAL + NAMED_PERSON_REFERRAL"]
    REP --> RECON
    MEM --> RECON
    NAMED --> RECON
```

### Diagram 7 — Front-of-Card QR Generation & Lookup Flow

```mermaid
sequenceDiagram
    participant GEN as membershipCardCanvas.ts
    participant CARD as Saved Digital / Printed Card
    actor V as Verifier or Member
    participant SCAN as BvaQrScannerPanel.tsx (jsQR)
    participant PUB as GET /api/memberships/:code
    participant UNL as POST /api/memberships/:code/unlock

    GEN->>CARD: Render CR80 Front (1080×680 logical / 2160×1360 PDF)
    Note over GEN,CARD: QR URL = {PUBLIC_SITE_ORIGIN}/?member=BVA-XXXXX#bva-membership\nError Correction Level M, 4-module pure white quiet zone
    V->>SCAN: Scan via Camera (local jsQR, zero upload) OR Upload Screenshot OR Deep Link URL
    SCAN->>SCAN: Extract & normalize BVA code
    SCAN->>PUB: GET /api/memberships/BVA-XXXXX
    PUB-->>V: Public Front Card ONLY (Name, Code, Town, Issue Date, Photo, Status)\nNO DOB, NO Address, NO Mobile
    opt Member wants Back of Card (DOB & Address) or Full PDF
        V->>UNL: POST /api/memberships/BVA-XXXXX/unlock { mobileNumber } or Firebase Bearer
        UNL-->>V: 200 OK { full personal record + short-lived bva_pat_* token in JS memory }
    end
```

### Diagram 8 — Operations Centre Authentication & RBAC Flow

```mermaid
sequenceDiagram
    actor S as BVA Authorized Staff
    participant GATE as OpsAuthGate.tsx (/ops)
    participant AUTH as /api/ops/auth/*
    participant DB as Cloud SQL (bva_staff_accounts, bva_staff_sessions)
    participant API as Protected /api/ops/* Endpoint

    S->>GATE: Enter Email + Password
    GATE->>AUTH: POST /api/ops/auth/login
    AUTH->>DB: Lookup account, check lockout, verify async scrypt password hash
    alt Invalid / Locked
        AUTH-->>GATE: 401 / 423 Locked (increment failed_attempts)
    end
    AUTH-->>GATE: 200 { mfaChallengeToken (short-lived) }
    S->>GATE: Enter 6-digit TOTP Authenticator Code
    GATE->>AUTH: POST /api/ops/auth/verify-mfa
    AUTH->>DB: Decrypt mfa_secret_enc (AES-256-GCM), verify TOTP window, INSERT SHA-256(token) into bva_staff_sessions
    AUTH-->>GATE: 200 { sessionToken (held strictly in React RAM), staffProfile + permissions[] }
    S->>API: Request with Authorization: Bearer <sessionToken>
    API->>DB: Verify non-revoked, non-expired token_hash + check ROLE_PERMISSIONS[role].has(permission)
    API->>DB: Write immutable entry to bva_ops_audit_logs (on mutations & PII reveals)
    API-->>S: Authorized Operational Response
```

### Diagram 9 — Infrastructure Topology

```mermaid
flowchart LR
    DNS["Public Domain / Cloud Run URL\nHTTPS TLS 1.3 [TLS Managed by GCP]"]
    CR["Google Cloud Run Service\nRegion: asia-east1 (App) [VERIFIED IN URL]\nNode.js + Express (Port 3000)\nContainer Instance(s) (1..N)"]
    SQL[("Google Cloud SQL PostgreSQL 18.6\nRegion: asia-southeast1 [VERIFIED IN REQUEST]\nmax_connections=50, shared_buffers=128MB\n⚠️ Cross-region latency if app=asia-east1 & DB=asia-southeast1")]
    FB["Firebase Auth Project\n(Google Sign-In Provider)"]
    GM["Google Maps Platform API"]
    NO_CDN["⚠️ No Dedicated CDN / Object Storage\n(87 MB media served via Cloud Run Express\n& member portraits stored as PG BYTEA)"]

    DNS --> CR
    CR -->|pg.Pool TLS/Proxy| SQL
    CR -.-> NO_CDN
    CR -.-> FB
    DNS -.-> GM
```

### Diagram 10 — Build & Deployment Pipeline

```mermaid
flowchart LR
    DEV["Developer Workstation / AI Studio Workspace\nTypeScript + React 19 + Express"]
    TEST["Automated Verification\n1. npm run lint (tsc --noEmit)\n2. node --test (102 unit/RBAC/SRE tests)\n3. npm run build (Vite → dist/)"]
    SCHEMA["Database Schema Sync\nDrizzle Kit Push / Migration\n(src/db/schema.ts → Cloud SQL)"]
    CONTAINER["Container Build & Deploy\nNODE_ENV=production\nnpm start → node/tsx server.ts"]
    LIVE["Live Service (Port 3000)\nServes dist/ static SPA + /api/*"]

    DEV --> TEST
    TEST --> SCHEMA
    TEST --> CONTAINER
    SCHEMA --> LIVE
    CONTAINER --> LIVE
```

### Diagram 11 — Backup, Disaster Recovery & High-Availability Target Architecture

```mermaid
flowchart TB
    subgraph Current["Current Verified State (Single-DB Baseline)"]
        C_CR["Cloud Run Express Container"]
        C_PG[("Cloud SQL PostgreSQL 18.6\nmax_connections=50\nBackup/PITR config: [UNKNOWN]")]
        C_CR --> C_PG
    end

    subgraph Target["Recommended Production HA/DR Architecture (500k–1M+ Members)"]
        T_CDN["Cloud CDN + Cloud Load Balancer + Cloud Armor WAF"]
        T_GCS["Google Cloud Storage Bucket\n(WebP/MP4 static assets + Private Member Portraits)"]
        T_CR["Auto-Scaling Cloud Run Fleet\n(min-instances=2, PG_POOL_MAX=5)"]
        T_RED["Memorystore Redis\n(Shared Rate Limits + Ward/Referral Cache)"]
        T_PGB["Cloud SQL Auth Proxy + PgBouncer\n(Transaction Connection Pooling)"]
        T_PGM[("Cloud SQL PostgreSQL HA Primary\n(Regional HA, Same Region as Cloud Run,\nAutomated Daily Backups + 7-Day PITR)")]
        T_PGR[("Read Replica\n(Operations Centre Analytics & Reports)")]

        T_CDN --> T_GCS
        T_CDN --> T_CR
        T_CR --> T_RED
        T_CR --> T_PGB
        T_PGB --> T_PGM
        T_PGM -->|Async Replication| T_PGR
        T_CR -->|Read-Only /ops/overview| T_PGR
        T_CR -->|Signed Photo Read/Write| T_GCS
    end
```
