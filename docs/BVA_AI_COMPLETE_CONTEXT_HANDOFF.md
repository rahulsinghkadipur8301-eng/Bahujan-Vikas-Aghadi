# Bahujan Vikas Aaghadi (BVA) Website — Complete AI Context Handoff (Sections A–M)

**Purpose:** Self-contained technical briefing so any future AI engineer or senior developer can immediately understand, maintain, harden, or extend the entire BVA digital platform accurately without re-reading all 69,432 lines of source code.  
**Snapshot Date:** 2026-11-30 | **Baseline Integrity:** Verified Read-Only Audit

---

## Section A — System Identity & Non-Negotiable Product Charter

- **Platform Name:** Bahujan Vikas Aaghadi (BVA) Official Website & Enterprise Membership System 5.0
- **Private Operations Interface Exact Name:** `BVA Membership Operations Centre` / `सदस्यत्व व्यवस्थापन केंद्र` (route: `/ops`)
- **Geographic Focus:** Vasai, Virar, Nalasopara, Naigaon, and Palghar (`VVCMC` — Vasai–Virar City Municipal Corporation)
- **Supported Public Languages:** Trilingual — Marathi (`mr`), English (`en`), Hindi (`hi`); Operations Centre is bilingual (`en` / `mr`).
- **Non-Negotiable Product Rules:**
  1. **Front-of-Card QR Only:** Unique membership QR MUST reside on the **Front** of the CR80 card; **NEVER** place a QR on the Back.
  2. **Public Two-Tab Membership UI:** Preserve strictly two public tabs: `Become a BVA Member` (`सदस्य व्हा`) and `My BVA Membership Card` (`माझे सदस्य ओळखपत्र`).
  3. **No False Identity Claims:** Never claim Aadhaar verification, voter-roll verification, or government ID checks.
  4. **Preserve Approved Card Artwork:** Do not alter the CR80 (`27:17`) royal-blue + gold BVA membership card design, yellow whistle badge, Hitendra Thakur (front) / Kshitij Thakur (back) cutouts, or Marathi taglines (`बहुजनांचा आवाज. विकासाचा ध्यास.` / `आम्ही अप्पांचे, अप्पा आमचे.`).
  5. **Zero Fabricated Metrics:** Never display mock/placeholder counts as real data in `/ops`.

---

## Section B — Complete Technology Map `[VERIFIED IN CODE]`

- **Frontend:** React `19.0.0`, TypeScript `~5.8.2` (`strict` NOT enabled), Vite `6.2.0`, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React `0.546.0`.
- **3D & Motion:** Three.js `0.183.2`, `@react-three/fiber` `9.5.0`, GSAP `3.14.2` (`ScrollTrigger`), Lenis `1.3.18`, Motion `12.23.24`. *(Note: `@react-three/drei` & `@google/genai` are installed but UNUSED — 0 imports.)*
- **Maps, Cards & QR:** `@vis.gl/react-google-maps` `1.7.1`, `qrcode` `1.5.4`, `jsqr` `1.4.0`, `jspdf` `4.2.1`.
- **Backend:** Node.js + Express `4.21.2` (`server.ts`, Port `3000`, `tsx` in dev, static `dist/` in prod).
- **Database:** Google Cloud SQL **PostgreSQL 18.6** via `drizzle-orm` `0.45.2` + `pg` `8.20.0` (`PG_POOL_MAX=20`). Local fallback/tests use `better-sqlite3` `12.4.1`.
- **Auth & Media:** Custom staff auth (`scrypt` + AES-256-GCM TOTP MFA + SHA-256 DB sessions) for `/ops`; optional Firebase Auth (`firebase` + `firebase-admin`) for citizen Google card linking; `pngjs` for portrait sanitization.

---

## Section C — UI & Visual Design System `[VERIFIED IN CODE]`

- **Exact Brand Hex Tokens (`src/index.css` & `membershipCardCanvas.ts`):**
  - Canvas: `#FAF9F5` (warm paper), `#F7F8FB` / `#F7F9FC` (off-white / ops bg), `#E2E8F0` (borders)
  - Primary Blue: `#073997` (royal blue), `#0A1B42` / `#081533` / `#10285D` (deep navy / ops sidebar), `#0C43B5 → #0A3596 → #082775` (card gradient), `#071A47` (card footer)
  - Official Yellow & Gold: `#FFF033` / `#FFF000` (whistle yellow), `#D4A000` / `#DFB955` / `#F2CA52` (metallic gold), `#9B7400` (dark gold)
  - Text: `#0F172A`, `#1E293B`, `#334155`, `#526075`
- **Fonts (`index.html`):** `Outfit` (display), `Inter` (UI), `Mukta` + `Noto Sans Devanagari` + `Tiro Devanagari Marathi` (Marathi/Hindi), `JetBrains Mono` (membership/referral codes).
- **Responsive Chrome:** Sticky top `Navbar.tsx` (desktop links collapse to hamburger below `xl`), fixed 5-tab `MobileBottomNav.tsx` on mobile (`Home`, `Leaders`, `Member`, `Work`, `Explore`), zero horizontal overflow across `1440px`, `768px`, and `390px` `[MEASURED]`.

---

## Section D — Public Website Functionality `[VERIFIED IN CODE]`

- **Custom Router (`src/utils/dossierRules.ts` + `src/App.tsx`):** 15 routes (`home`, `about`, `leadership`, `organisation`, `jansampark-karyalay`, `work`, `development`, `vision`, `elections`, `news`, `media`, `publications`, `explore`, `contact`, `ops`), plus alias paths (`/explore-vasai-virar`, `/offices`, `/surya`, `/admin` → `/ops`) and 13 homepage scroll-spy section IDs.
- **Key Interactive Public Modules:**
  - Persistent 3D Whistle background (`BVA3DBackground.tsx`) + Elections interactive 3D Whistle (`Whistle3DCanvas.tsx`).
  - Kshitij Podium 3D scroll showcase (`KshitijPodium3DShowcase.tsx`).
  - 70 BVA Nagarsevaks searchable directory (`NagarsevakDirectory.tsx`).
  - 17+ Jansampark Karyalay searchable/filterable offices (`JansamparkKaryalayView.tsx`).
  - Interactive Google Maps Vasai–Virar tourism & heritage explorer (`DiscoverVasaiVirarExplorer.tsx`, favorites saved in `localStorage`).
  - All editorial data currently resides in static `src/data/*.ts` files (`578 KB`).

---

## Section E — Membership & Referral Architecture `[VERIFIED IN CODE]` `[VERIFIED IN DATABASE]`

- **10 Public API Endpoints (`/api/memberships/*` in `server.ts`):** `GET /health`, `GET /wards`, `GET /locations`, `POST /suggest-wards`, `GET /referrals/validate`, `GET /photos/:objectKey`, `POST /`, `POST /:code/unlock`, `GET /:code/personal`, `GET /:code`.
- **Strict Crockford Base32 Code Formats (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`, excludes `I, L, O, U`):**
  - Member: `BVA-XXXXX` (5 chars, `33.55M` capacity; doubles as member's own referral code — never issue a second code)
  - Nagarsevak / Ward Representative: `BVA-XXXXX` (5 chars)
  - Admin Named Individual: `BVA-XXX` (3 chars, `32,768` cap with 75%/92%/100% guards) or `BVA-XXXX` (4 chars, `1.048M` cap)
  - Legacy: `BVA-XXXXX-XXXXX-XXXXX-XXXXX` and `W001-XXXX` preserved read-only for backward lookup
- **Global Uniqueness:** Every active code across all owner types shares the single `bva_referral_codes` PK table inside atomic PostgreSQL transactions.
- **4-Source Single-Attribution Invariant:** `Total Issued === DIRECT + WARD_REPRESENTATIVE + MEMBER_REFERRAL + NAMED_PERSON_REFERRAL`.
- **Card Engine (`membershipCardCanvas.ts`):** Logical `1080×680`, PNG `1620×1020`, 2-page PDF `243×153 pt` rasterized at `2160×1360` (640 DPI), QR Error Correction `M` with 4-module white quiet zone encoding `{PUBLIC_SITE_ORIGIN}/?member=BVA-XXXXX#bva-membership`.
- **Database Schema (22 PostgreSQL Tables):**
  - Location Ref (6): `bva_municipal_jurisdictions`, `bva_towns_stations`, `bva_localities` (94), `bva_locality_aliases` (295), `bva_ward_locality_relations` (168), `bva_wards` (19).
  - Core Membership & Referrals (6): `bva_memberships`, `bva_member_photos` (`BYTEA` portraits), `bva_referral_codes`, `bva_referral_records`, `bva_representatives`, `bva_named_referral_owners`.
  - Governance & Ops (7): `bva_ward_corrections`, `bva_duplicate_cases`, `bva_support_cases`, `bva_staff_accounts`, `bva_staff_sessions`, `bva_ops_audit_logs`, `bva_ops_telemetry_events`.
  - Legacy / Auth (3): `users`, `audit_logs` (unused), `cms_records` (unused).

---

## Section F — Administration & Operations Centre (`/ops`) `[VERIFIED IN CODE]`

- **36 Protected Endpoints (`/api/ops/*` in `src/server/opsRouter.ts`, `3,043` lines).**
- **11 UI Modules (`src/views/OperationsCentreView.tsx`):** Overview Dashboard, Membership Records, Card & QR Operations, Ward Directory, Representatives & Codes, Named & Global Codes, Referrals & Reconciliation, Duplicate Review, Member Support (10 categories), Staff & Audit Logs, System Health.
- **7 RBAC Roles (`src/server/opsRbac.ts`, `21` permissions):** `system_owner`, `ops_manager`, `ward_coordinator`, `rep_coordinator`, `support_agent`, `security_reviewer`, `tech_operator`.
- **Privacy Guardrails:** PII masked by default in lookup; revealing mobile/DOB/address requires `members:reveal_pii` + explicit reason + immutable `bva_ops_audit_logs` entry; granular locality counts `< 5` are suppressed (`applySmallLocalityPrivacyMask`).

---

## Section G — Infrastructure & Deployment `[VERIFIED IN DEPLOYMENT]` `[VERIFIED IN DATABASE]`

- **Current Live DB:** Cloud SQL PostgreSQL 18.6 (`asia-southeast1`), `max_connections = 50`, `shared_buffers = 128MB`, `work_mem = 4MB`, `db_size = 10 MB`.
- **Current App Runtime:** Cloud Run (`asia-east1`), Express serving both `/api/*` and `dist/` (`7.5 MB`) + `public/` (`87 MB`).
- **Build & Start Scripts (`package.json`):** Dev `"dev": "tsx server.ts"`, Build `"build": "vite build"`, Lint `"lint": "tsc --noEmit"`, Tests `node --test ...` (`102/102` PASS).
- **Unknown External Settings (Verify in GCP Console):** Cloud Run min/max instances & memory, Cloud SQL automated backups & PITR, GCP Secret Manager bindings, Cloud Armor WAF, custom domain DNS/TLS.

---

## Section H — Traffic, Capacity & Performance Baseline `[MEASURED]` `[INFERRED]`

- **Production JS Bundle:** `dist/assets/index-BmeUdELM.js` = **`6.6 MB`** (unsplit monolith — includes `/ops`, Three.js, GSAP, Motion, Lenis, jsPDF, jsQR, Google Maps).
- **Static Media:** `public/` = **`87 MB`** (`42.8 MB` MP4 videos, `25.5 MB` top 13 uncompressed PNGs, `1.3 MB` GLB).
- **Safe Current Capacity (Unmodified Micro DB):** ~`100–250` concurrent users, ~`10–20` signups/sec, max **2** Cloud Run containers (`2 × PG_POOL_MAX(20) = 40 < 50`).
- **Benchmark Distinction:** The `500,000`-row synthetic benchmark in `scripts/sre/` ran against local `better-sqlite3` — it proves query/index scaling only, **NOT** live Cloud SQL micro-tier throughput.

---

## Section I — Security & Privacy Model `[VERIFIED IN CODE]`

- **At Rest:** AES-256-GCM encrypted member mobile/DOB/address and staff TOTP secrets (`MEMBERSHIP_ENCRYPTION_KEY`); HMAC-SHA256 blind indexes for duplicate lookup; async `scrypt` password/mobile hashing; SHA-256 hashed staff session tokens.
- **In Memory Only:** Staff session Bearer tokens and member personal unlock tokens (`bva_pat_*`) and Firebase ID tokens are **NEVER** written to `localStorage` or `sessionStorage`.
- **Public Read Protection:** `GET /api/memberships/:code` never returns DOB, mobile, or address; `jsQR` scans camera frames strictly client-side; `photoSanitizer.ts` strips EXIF/GPS metadata and enforces `<= 450 KB`.
- **Security Gaps to Close:** In-memory rate limits (`SlidingWindowRateLimiter`), missing `CSP`/`HSTS`, missing `Disallow: /ops` in `robots.txt`, silent SQLite fallback if `DATABASE_URL` unset.

---

## Section J — Open Issues & Prioritized P0/P1 Risks

1. **[P0] Cloud SQL Connection Exhaustion:** `max_connections=50` vs `PG_POOL_MAX=20` fails at ≥3 Cloud Run instances → upgrade DB + add PgBouncer + lower pool to `5–8`.
2. **[P0] PostgreSQL `BYTEA` Portrait Bloat:** `bva_member_photos` will hit `75–150 GB` at `500k–1M` members → migrate binary storage to private GCS.
3. **[P0] `6.6 MB` Unsplit JS + `87 MB` Unoptimized Media + No CDN:** Add `React.lazy`, Vite `manualChunks`, WebP/AVIF conversion, and Cloud CDN.
4. **[P0] In-Memory Rate Limit & Rally CGNAT Blocking:** Move to Memorystore Redis + CGNAT-safe Turnstile throttling.
5. **[P0] Silent Prod SQLite Fallback:** Hard-exit in `NODE_ENV=production` if `DATABASE_URL` is missing.
6. **[P1] Cross-Region Split (`asia-east1` vs `asia-southeast1`):** Co-locate both in `asia-south1` (Mumbai).
7. **[P1] Unverified Cloud Backups/PITR & Key Escrow:** Configure Regional HA, 7-day PITR, Secret Manager + offline encryption key escrow.
8. **[P1] Code Maintainability & Cleanup:** Split `BvaMembershipSection.tsx` (`3,256L`) & `opsRouter.ts` (`3,043L`); remove unused `@google/genai`, `@react-three/drei`, legacy `AdminCMSModal.tsx`; enable `tsconfig` `"strict": true`; add root ErrorBoundary & `/ops` in `robots.txt`.

---

## Section K — Future Development Invariants & Constraints (DO NOT BREAK)

1. **NEVER** break the 4-source reconciliation invariant (`Total === DIRECT + WARD_REPRESENTATIVE + MEMBER_REFERRAL + NAMED_PERSON_REFERRAL`).
2. **NEVER** issue a separate referral code for members (their `BVA-XXXXX` membership code IS their referral code) and **NEVER** allow codes outside `bva_referral_codes` PK uniqueness.
3. **NEVER** expose DOB, mobile number, or residential address in `GET /api/memberships/:code` or any unauthenticated endpoint.
4. **NEVER** write `/ops` session tokens, `bva_pat_*` tokens, or Firebase ID tokens to `localStorage`/`sessionStorage`.
5. **NEVER** move the QR code off the Front of the card or add a second QR to the Back.
6. **NEVER** reintroduce synchronous `crypto.scryptSync` on Express request paths (keep async `scrypt`).
7. **NEVER** modify `src/db/schema.ts` without pushing migrations and preserving existing 9 SRE indexes.

---

## Section L — Exact Source File Reference Map

| Domain | Authoritative Files |
|---|---|
| Server Entry & Public API | `/server.ts`, `/src/server/postgresMembershipStore.ts`, `/src/server/membershipSecurity.ts`, `/src/server/photoSanitizer.ts`, `/src/server/wardSeed.ts` |
| Operations Centre API & RBAC | `/src/server/opsRouter.ts`, `/src/server/opsRbac.ts`, `/src/server/opsCrypto.ts` |
| Database Schema & Pool | `/src/db/schema.ts`, `/src/db/index.ts`, `/src/db/users.ts`, `/src/db/drizzle.config.ts` |
| Membership Rules & Card Engine | `/src/utils/membershipRules.ts`, `/src/utils/membershipCardCanvas.ts`, `/src/utils/wardSuggestionRules.ts` |
| Membership UI | `/src/components/membership/BvaMembershipSection.tsx`, `MembershipCardPreview.tsx`, `BvaQrScannerPanel.tsx` |
| Operations Centre UI | `/src/views/OperationsCentreView.tsx`, `/src/components/ops/*` (`7` files) |
| Routing, Layout & Home | `/src/App.tsx`, `/src/utils/dossierRules.ts`, `/src/views/HomeView.tsx`, `/src/components/Navbar.tsx`, `MobileBottomNav.tsx` |
| 3D & Animations | `/src/components/bva3d/*` (`13` files), `/src/components/three/*` (`7` files), `/src/hooks/useCinematicRouteAndScroll.ts` |
| Editorial & Geo Data | `/src/data/*.ts`, `/src/data/dossier/*.ts` |
| Tests & SRE Harnesses | `/src/server/membershipStore.test.ts`, `opsRbac.test.ts`, `sreReliability.test.ts`, `/scripts/sre/*` |

---

## Section M — Evidence Confidence & Freshness

- **Freshness Date:** 2026-11-30 (verified immediately post-SRE hardening, with `102/102` tests passing and live PostgreSQL 18.6 inspected).
- **High Confidence (`[VERIFIED IN CODE]` / `[VERIFIED IN DATABASE]` / `[MEASURED]`):** All 46 API routes, all 22 PostgreSQL tables & live settings (`max_connections=50`, `shared_buffers=128MB`), production bundle size (`6.6 MB`), `public/` media sizes (`87 MB`), live Chromium desktop/tablet/mobile DOM & visual checks, RBAC matrix, and cryptographic design.
- **Requires External GCP Console Verification (`[UNKNOWN]`):** Cloud Run scaling/CPU/RAM config, Cloud SQL automated backups & PITR schedule, GCP Secret Manager & KMS key escrow, custom domain DNS/TLS/Cloud Armor WAF, and actual GCP billing history.
