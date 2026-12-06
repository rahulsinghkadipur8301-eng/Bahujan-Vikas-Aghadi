# 10 — Complete Technology Inventory, System Architecture & 35-Table Database Deep Dive

> **Strict Usage Audit Rule:** Libraries present in `package.json` but unused in source code are explicitly flagged as **UNUSED** rather than misreported as active production dependencies.

---

## PART A — Verified Technology Stack Inventory

### 1. Actively Used Technologies (Verified via Direct Import Scan)

| Technology | Installed Version | Active Files | Where Used | Why Selected & Functionality Enabled | Essential? | Perf / Security / Maintenance Notes | Alternatives | Complexity |
|---|---|---|---|---|---|---|---|---|
| **React** | `19.0.1` | 101 `.tsx` | Entire frontend SPA (public, `/ops`, `/event`) | Modern component UI, hooks, `React.lazy`/`Suspense` splitting | Yes | Needs aggressive route-level code splitting (`App.tsx` currently bundles 4.29 MB). | Vue, Svelte, Next.js | Medium |
| **TypeScript** | `7.0.2` | 209 `.ts`/`.tsx` | Full-stack shared domain types & validation | Compile-time type safety across schema, API, and UI | Yes | Prevents contract drift between frontend forms & backend DB queries. | Plain JS + JSDoc | Medium |
| **Vite** | `8.3.0` | `vite.config.ts` | Dev middleware + production static SPA bundler | Fast ESM builds, Tailwind v4 integration | Yes | Configure `manualChunks` + dynamic imports to slash initial chunk size. | Webpack, Rspack, Next.js | Low |
| **Tailwind CSS** | `4.3.3` | `src/index.css` + all `.tsx` | Responsive UI styling across all 3 portals | Rapid consistent design tokens (`26.5 kB` gzipped CSS) | Yes | Very efficient CSS footprint; zero inline style sprawl. | CSS Modules, Chakra UI | Low |
| **Three.js** | `0.187.0` | 20 files | `src/components/bva3d/*`, `src/components/three/*` | Renders 3D BVA Glass Whistle (`bva_whistle.glb`) & interactive emblem | Optional (Brand) | Heavy initial JS + GPU RAM impact on budget phones; must lazy-load. | Babylon.js, static WebP/Lottie | High |
| **@react-three/fiber** | `9.8.2` | 4 files | `BVA3DBackground.tsx`, `Whistle3DCanvas.tsx` | Declarative React bindings for Three.js scene lifecycle | Optional (Brand) | Tied to Three.js lazy-loading optimization. | Imperative Three.js | High |
| **GSAP** | `3.15.1` | 5 files | `App.tsx`, `useCinematicRouteAndScroll.ts`, 3D scroll sync | ScrollTrigger choreography & route transitions | Optional | Overlaps with `motion` + `lenis`; consider consolidating to cut bundle weight. | CSS Scroll-Driven, Motion | Medium |
| **Motion** | `12.23.24` | 10 files | `HomeView.tsx`, `Navbar.tsx`, timeline spring progress | Declarative `whileInView`, `AnimatePresence`, spring animations | Optional | Clean React ergonomics; good candidate as single animation engine. | GSAP, CSS transitions | Medium |
| **Lenis** | `1.3.27` | 1 file | `src/App.tsx:129-162` | Desktop wheel smooth scrolling (auto-off on touch/mobile) | Optional | Low value relative to extra scroll loop complexity on desktop. | Native CSS `scroll-behavior` | Low |
| **@vis.gl/react-google-maps** | `1.10.2` | 3 files | `DiscoverVasaiVirarExplorer.tsx` | Interactive 63-destination Vasai–Virar heritage map | Moderate | Requires client-owned referrer-locked Google Maps API key. | Leaflet + OpenStreetMap | Medium |
| **Lucide React** | `0.546.0` | 35+ files | Consistent SVG icon library across all portals | Crisp tree-shakable vector icons | Yes | Minimal bundle overhead when tree-shaken. | Heroicons, Phosphor | Low |
| **jsPDF** | `4.2.1` | 1 file | `MembershipCardPreview.tsx` | Client-side ISO ID-1 (`85.60×53.98 mm`) card PDF download | Yes | Lazy-load on demand; verify iOS Safari download UX. | `pdf-lib`, server PDF | Medium |
| **qrcode** | `1.5.4` | 6 files | Card preview & verification QR generation | Standards-compliant QR matrix generation | Yes | Lightweight; ready to encode signed `v2:BVA-XXXXX:<sig>` payloads. | `qr-code-styling` | Low |
| **jsQR** | `1.4.0` | 2 files | `EventMobileQrScanner.tsx`, `BvaQrScannerPanel.tsx` | Universal fallback QR decoder for iOS Safari / older browsers | Yes | Unmaintained upstream; paired safely behind native `BarcodeDetector`. | `zxing-wasm`, `html5-qrcode` | Medium |
| **Node.js & Express** | `22.x` / `4.21.2` | 15 files (`server.ts`, `src/server/*`) | REST API (69 endpoints), auth, RBAC, exports, proxy | Mature, low-latency HTTP server & middleware pipeline | Yes | Add Helmet security headers, Redis rate limits, fail-closed env checks. | Fastify, Hono, NestJS | Medium–High |
| **Drizzle ORM** | `0.45.4` | 12 files | `src/db/schema.ts`, all PostgreSQL queries | Type-safe parameterized SQL (0 `sql.raw` occurrences) | Yes | Eliminates SQLi; clean up duplicate `.unique()` + `uniqueIndex()` pairs. | Prisma, Kysely | Medium |
| **pg (`node-postgres`)** | `8.23.1` | 1 file | `src/db/index.ts` | PostgreSQL connection pool (Cloud SQL Unix socket + TCP) | Yes | Pool `PG_POOL_MAX=20` must drop to `5–10` + add PgBouncer at scale. | `postgres.js` | Medium |
| **Node `crypto` & `zlib`** | Built-in | `opsCrypto.ts`, `membershipSecurity.ts`, `exportGenerator.ts` | `scrypt`, `AES-256-GCM`, RFC-6238 TOTP, HMAC, OOXML `.xlsx` ZIP | Zero external CVE surface for auth crypto & spreadsheet generation | Yes | Remove `SQL_PASSWORD` key fallback; enforce Secret Manager keys. | `argon2`, `exceljs`, `otplib` | High |
| **photoSanitizer** | Custom | `src/server/photoSanitizer.ts` | Magic-byte validation + EXIF/XMP/IPTC metadata stripping | Zero-dependency image security & privacy protection | Yes | Consider `sharp` re-encoding + GCS direct upload in Phase 2. | `sharp` | Medium |
| **Firebase Auth / Admin** | `13.4.0` / `13.10.0` | 1 client / 2 server files | Optional citizen personal card unlock (`optionalAuth`) | Optional SSO link for members | Optional | Lazy-load client SDK so non-Firebase visitors don't pay bundle cost. | Native OTP / SMS auth | Medium |
| **better-sqlite3** | `13.2.0` | 2 files | Local unit tests & dev fallback (`membershipStore.ts`) | Fast deterministic test harness without external DB | Dev/Test only | Exclude from Cloud Run production runtime image (`devDependency`). | Testcontainers Postgres | Low |
| **pngjs** | `7.0.0` | 1 file | Server/test image helper | Lightweight PNG parsing | Minor | Keep in dev/test only if unused in runtime routes. | `sharp` | Low |

### 2. Unused / Configured-Only Dependencies & Infrastructure

| Item | Current Reality (Verified) | Action Required |
|---|---|---|
| **`@google/genai` (`2.4.0`)** | **0 imports** in `src/`, `server.ts`, `api/`. Pulls in High-severity transitive `ws` vulnerability (`docs/audit/06`). | Uninstall immediately before production launch. |
| **`@react-three/drei` (`10.7.9`)** | **0 imports** in `src/`. Unused package weight. | Uninstall during Phase 1 cleanup. |
| **Docker (`Dockerfile`)** | Configured for Cloud Run (`node:22-slim`, `API_ONLY=true`), uses unpinned `npm install` + runtime `tsx`. | Pin lockfile (`npm ci`) and compile TypeScript to JS before production container deploy. |
| **Google Cloud Run** | Configured (`server.ts`, `Dockerfile`, `.env.example`), **NOT YET LIVE VERIFIED** behind Vercel domain. | Deploy to `asia-south1` (Mumbai) and cut over Vercel proxy. |
| **Google Cloud SQL (PostgreSQL 18.6)** | Active original dev database (`12.11 MB`, `max_connections=50`, `128 MB shared_buffers`). | Upgrade tier, verify PITR backups & Deletion Protection before public traffic. |
| **Vercel (`vercel.json`, `api/index.ts`)** | Hosts static SPA + reverse-proxy serverless function forwarding `/api/*` -> `CLOUD_RUN_API_URL`. | Set `CLOUD_RUN_API_URL` + `BVA_PROXY_SHARED_SECRET` to end Neon/Cloud SQL split-brain. |
| **Google Cloud Storage (GCS) + Cloud CDN** | **PLANNED** (not yet provisioned/wired). Currently photos are Base64 in PostgreSQL and 87 MB media sit in `public/`. | Required before >50K members or heavy public traffic spikes. |
| **Redis / Cloud Armor / Cloud Monitoring** | **PLANNED** (not yet deployed). Currently in-memory rate limiters only. | Required before major public enrollment drives. |

---

## PART B — System Architecture & Data Flows (15 Mermaid Diagrams)

### 1. Public Website & Deployment Architecture (Flows 1, 2, 3, 4)
```mermaid
flowchart LR
  User["Citizen / Volunteer Browser<br/>(Mobile & Desktop)"] -->|HTTPS| VercelEdge["Vercel Edge CDN<br/>(React 19 + Vite Static SPA)"]
  User -->|HTTPS /api/*| VercelProxy["Vercel Serverless Proxy<br/>(api/index.ts)<br/>SSRF Guard + Proxy Secret"]
  VercelProxy -->|HTTPS + X-BVA-Proxy-Secret| CloudRun["Google Cloud Run (asia-south1)<br/>Express 4.21 API-Only Container<br/>(server.ts)"]
  CloudRun -->|Cloud SQL Auth Proxy<br/>Unix Socket /cloudsql/...| CloudSQL[("Google Cloud SQL<br/>PostgreSQL 18.6<br/>35 Tables via Drizzle ORM")]
  CloudRun -.->|Planned Phase 1/2| GCS[("Private GCS Bucket<br/>Member Photos + CDN Media")]
  CloudRun -.->|Planned Phase 1/2| Redis[("Redis Rate Limits & Cache")]
```

### 2. Membership Registration Flow (Flow 5)
```mermaid
sequenceDiagram
  participant C as Citizen Browser
  participant API as POST /api/memberships
  participant San as photoSanitizer.ts
  participant DB as PostgreSQL (Atomic Tx)
  C->>API: Submit form + photo + Idempotency-Key + optional referralCode
  API->>API: Validate schema (membershipRules.ts) + check rate limit
  API->>San: Magic-byte verify (JPEG/PNG/WebP <= 450KB) & strip EXIF/XMP
  API->>API: Async scrypt hash mobile + CSPRNG BVA-XXXXX code
  API->>DB: BEGIN TX: Insert photo, membership, referral_code, referral_record, card_issuance (v1)
  DB-->>API: COMMIT (collision retry on unique violation; flag duplicate queue if matched)
  API-->>C: 201 Created + Personal Card Record + 30-min HMAC bva_pat_* token
```

### 3. Digital Membership Card Generation Flow (Flow 6)
```mermaid
flowchart LR
  Rec["Verified Member Record<br/>(BVA-XXXXX, Photo, Ward, QR URL)"] --> Preview["MembershipCardPreview.tsx<br/>ISO ID-1 85.60 x 53.98 mm"]
  Preview --> QRGen["qrcode 1.5.4 Matrix"]
  Preview --> PDF["jsPDF 4.2.1<br/>Print-Ready CR80 Front/Back PDF"]
  Preview --> PNG["Canvas Raster Export<br/>Downloadable PNG"]
```

### 4. QR Verification Flow (Flow 7)
```mermaid
sequenceDiagram
  participant V as Verifier / Camera Scanner
  participant API as GET /api/memberships/:code
  participant DB as PostgreSQL
  V->>API: Scan QR URL / Submit BVA-XXXXX (+ Phase 1 signed ?sig=...)
  API->>DB: SELECT membership + status + photo ref
  API->>DB: INSERT INTO bva_qr_verifications (audit log)
  DB-->>API: Active / Revoked / Inactive / Not Found
  API-->>V: Render status badge & verification details
```

### 5. Administrative Login & TOTP MFA Flow (Flow 8)
```mermaid
sequenceDiagram
  participant S as Staff Browser (/ops)
  participant API as /api/ops/auth/*
  participant DB as bva_staff_accounts & sessions
  S->>API: POST /login (email + password)
  API->>DB: Verify scrypt hash (constant time)
  alt MFA Enabled
    API-->>S: Challenge pending TOTP (6-digit)
    S->>API: POST /verify-mfa (TOTP code)
    API->>API: Decrypt AES-256-GCM secret & verify RFC-6238 code (+/- 30s)
  end
  API->>DB: Store SHA-256(sessionToken) in bva_staff_sessions
  API-->>S: Set HttpOnly SameSite Cookie + Role & 28-Permission Matrix
```

### 6. Member Editing & Immutable Audit History Flow (Flow 9)
```mermaid
flowchart LR
  Admin["Authorized Staff (/ops)"] -->|POST /reveal-pii| Audit1["Log PII Reveal<br/>bva_ops_audit_logs"]
  Admin -->|PATCH /members/:code/edit| Validate["Check Permission &<br/>Record Version"]
  Validate --> Tx["PostgreSQL Update<br/>bva_memberships"]
  Tx --> Rev["Append Snapshot<br/>bva_member_revisions"]
  Tx --> Audit2["Append Actor & Diff<br/>bva_ops_audit_logs"]
```

### 7. Ward Assignment & Admin Correction Flow (Flow 10)
```mermaid
flowchart LR
  Input["Town + Locality (MR/HI/EN) + PIN"] --> Engine["POST /suggest-wards<br/>wardSuggestionRules.ts"]
  Engine --> Tables["bva_localities + bva_locality_aliases<br/>+ bva_ward_locality_relations"]
  Tables --> Rank["Primary Ward + Honest<br/>Boundary Warnings"]
  Rank --> Member["Assigned on bva_memberships"]
  Member -->|Admin Correction| Corr["POST /api/ops/members/:code/correct-ward<br/>Logs bva_ward_corrections"]
```

### 8. Event Creation, Mobile QR Scanning & Attendance Reporting (Flows 11, 12, 13)
```mermaid
sequenceDiagram
  participant O as Organizer Phone (/event/*)
  participant API as /api/event-portal/events/*
  participant DB as PostgreSQL
  O->>API: POST /events (title, venue, ward, status=open)
  API->>DB: INSERT INTO bva_events
  loop Rally Gate Check-In (Multiple Phones)
    O->>O: Camera (BarcodeDetector -> jsQR) + generate clientRequestId
    O->>API: POST /:eventId/check-in (code, clientRequestId)
    API->>DB: Check bva_event_checkin_requests (idempotent replay)
    API->>DB: Validate active member + INSERT bva_event_attendance ON CONFLICT DO NOTHING
    API->>DB: INSERT bva_event_scan_events (valid / duplicate / invalid)
    API-->>O: Green Checked-In / Amber Duplicate / Red Invalid + Live Total
  end
  O->>API: POST /:eventId/export (csv | xlsx | pdf)
  API->>DB: Log bva_export_audit_logs & stream sanitized file
```

### 9. Data Backup, Recovery & Security Boundaries (Flows 14 & 15)
```mermaid
flowchart TB
  subgraph PublicZone["Public Unauthenticated Zone"]
    PubWeb["14 Public Routes + /api/memberships/wards,locations,suggest-wards"]
    PubReg["POST /api/memberships (Needs Turnstile + Redis)"]
  end
  subgraph IsolatedEventZone["Isolated Volunteer Zone (/event/*)"]
    EvAuth["Organizer Cookie + CSRF Origin Check"]
    EvOps["Create Events + Scan QR + Event Export ONLY"]
  end
  subgraph PrivilegedCrmZone["Privileged Operations Zone (/ops/*)"]
    OpsAuth["Staff Scrypt + HttpOnly Cookie + TOTP MFA + 7-Role RBAC"]
    OpsData["Masked PII Reveal + Edits + Revisions + Audit + Exports"]
  end
  subgraph DataRecoveryZone["Cloud SQL Data & DR Layer (asia-south1)"]
    PG[("Cloud SQL PostgreSQL<br/>Automated Backups + PITR Target<br/>(Status: UNKNOWN / Must Verify)")]
    Runbook["scripts/sre/dr-pitr-runbook.sh<br/>(Untested Drill -> Phase 1 Gate)"]
  end
  PublicZone --> PG
  IsolatedEventZone --> PG
  PrivilegedCrmZone --> PG
  PG -.-> Runbook
```

---

## PART C — Complete 35-Table PostgreSQL Database Deep Dive (`src/db/schema.ts`)

### Entity Relationship Diagram (Core Domain Relationships)
```mermaid
erDiagram
  bva_municipal_jurisdictions ||--o{ bva_towns_stations : contains
  bva_towns_stations ||--o{ bva_localities : contains
  bva_localities ||--o{ bva_locality_aliases : has_aliases
  bva_wards ||--o{ bva_ward_locality_relations : maps
  bva_localities ||--o{ bva_ward_locality_relations : maps
  bva_wards ||--o{ bva_representatives : represented_by
  bva_wards ||--o{ bva_memberships : residential_ward
  bva_member_photos ||--o| bva_memberships : portrait
  bva_referral_codes ||--o{ bva_referral_records : attributes
  bva_memberships ||--o{ bva_card_issuances : card_versions
  bva_memberships ||--o{ bva_member_revisions : edit_history
  bva_memberships ||--o{ bva_ward_corrections : ward_changes
  bva_memberships ||--o{ bva_qr_verifications : verify_logs
  bva_events ||--o{ bva_event_attendance : attendees
  bva_events ||--o{ bva_event_scan_events : scan_attempts
  bva_events ||--o{ bva_event_checkin_requests : idempotency
  bva_event_attendance ||--o{ bva_attendance_corrections : admin_fixes
  bva_staff_accounts ||--o{ bva_staff_sessions : sessions
  bva_staff_accounts ||--o{ bva_ops_audit_logs : actors
  bva_event_organizer_accounts ||--o{ bva_event_organizer_sessions : sessions
```

### Complete 35-Table Catalog

| # | Table Name | Purpose | Key Columns & Constraints / Indexes | Associated APIs & Features | Security Classification | Growth & Perf Risks |
|---|---|---|---|---|---|---|
| 1 | `bva_memberships` | Core citizen membership master record | PK `id`, UNIQUE `membership_code`, UNIQUE `idempotency_key`, `full_name`, `dob`, `gender`, `mobile_number_hash`, `mobile_last4`, `address`, `pin_code`, `residential_ward_id`, `qr_token_version`, `status`. **22 indexes (duplicate unique indexes!)** | `/api/memberships/*`, `/api/ops/members/*`, `/api/event-portal/*` | **High-Sensitivity PII** | 22 indexes cause write/WAL amplification; prune to ~8–10 indexes; add `pg_trgm` for search. |
| 2 | `bva_member_photos` | Member portrait storage | PK `object_key` (UUID), `mime_type`, `data_base64` (TEXT), `sha256`, `byte_length` | `POST /api/memberships`, `GET /photos/:objectKey` | **Sensitive Biometric/Face PII** | **CRITICAL:** Base64 in PG hits 735 GB–2.17 TB at 35L; migrate to private GCS before >50K. |
| 3 | `bva_municipal_jurisdictions` | Top-level municipal body (`VVCMC`) | PK `jurisdiction_id`, names (EN/MR/HI) | `/locations`, `/ops/wards` | Public Reference | Static (1 row); cache in memory/Redis. |
| 4 | `bva_towns_stations` | Regional towns/stations (`4` seeded) | PK `town_id`, FK `jurisdiction_id` | `/locations`, `/suggest-wards` | Public Reference | Static (4 rows); cacheable. |
| 5 | `bva_wards` | Configured operational wards (`19` seeded) | PK `ward_id`, `ward_number`, EN/MR/HI names, verification status | `/wards`, `/ops/wards/*` | Public Reference | Low growth (19–115 rows); missing FK from `bva_memberships`. |
| 6 | `bva_localities` | Vasai–Virar neighborhoods (`94` seeded) | PK `locality_id`, FK `town_id`, `pin_code` | `/locations`, `/suggest-wards` | Public Reference | Low growth; cacheable. |
| 7 | `bva_locality_aliases` | Multilingual locality spellings (`295` seeded) | PK `id`, FK `locality_id`, `alias_text`, `lang` | `/suggest-wards` | Public Reference | Low growth; cacheable. |
| 8 | `bva_ward_locality_relations` | Primary & boundary ward-locality map (`168` seeded) | PK `id`, FKs `ward_id`, `locality_id`, `relation_type` | `/suggest-wards`, `/ops/wards` | Public Reference | Low growth; cacheable. |
| 9 | `bva_representatives` | Nagarsevaks / authorized ward reps | PK `rep_id`, UNIQUE `referral_code` (×2 dup index!), `ward_id`, `status` | `/api/ops/representatives` | Internal Operational | Low growth (70–500 rows); drop dup index. |
| 10 | `bva_named_referral_owners` | Admin-created named referral holders | PK `owner_id`, UNIQUE `active_referral_code` (×2 dup index!) | `/api/ops/named-referrals` | Internal Operational | Low growth; drop dup index. |
| 11 | `bva_referral_codes` | Global anti-collision code registry | PK `code`, `owner_type` (`member`/`rep`/`named`), `owner_ref_id`, `status` | `/referrals/validate`, `/ops/referral-codes` | Internal Operational | 1:1 growth with members (~35L rows at max); keep lean PK index. |
| 12 | `bva_referral_records` | Single-source enrollment attribution | PK `id`, UNIQUE `new_membership_code` (×2 dup index!), `source_type`, `referral_code` | Registration, `/ops/referrals` | Internal Operational | 1:1 with members; add FK to `bva_memberships` & drop dup index. |
| 13 | `bva_ward_corrections` | Immutable ward reassignment history | PK `id`, `membership_code`, `previous_ward_id`, `new_ward_id`, `actor_staff_id`, `reason` | `/ops/members/:code/correct-ward` | Audit / PII Ref | Low–moderate growth; add FK to `bva_memberships`. |
| 14 | `bva_duplicate_cases` | Suspected duplicate registration queue | PK `case_number`, `membership_code`, `matched_code`, `status`, `resolution_note` | `/api/ops/duplicates` | Internal PII Ops | Moderate growth; index on `status`. |
| 15 | `bva_support_cases` | 10-category citizen support tickets | PK `case_number`, `membership_code`, `category`, `status`, `notes` | `/api/ops/support-cases` | Internal PII Ops | Moderate growth; index on `(status, created_at)`. |
| 16 | `bva_staff_accounts` | Internal CRM staff users | PK `id`, UNIQUE `email` (×2 dup index!), `password_hash`, `role`, `mfa_enabled`, `mfa_secret_enc` | `/api/ops/auth/*`, `/api/ops/staff` | **Critical Auth Secret** | Tiny (<100 rows); mandate MFA & drop dup index. |
| 17 | `bva_staff_sessions` | Active CRM staff sessions | PK `session_id`, FK `staff_id`, UNIQUE `token_hash` (×2 dup index!), `expires_at`, `revoked_at` | All `/api/ops/*` auth | **Critical Auth Token** | Prune expired sessions periodically; drop dup index. |
| 18 | `bva_ops_audit_logs` | Append-only admin action trail | PK `id`, `actor_staff_id`, `action`, `target_id`, `details_json`, `created_at` | `/api/ops/audit-logs` | **Security Audit** | High growth; range-partition monthly in Phase 2 + stream to Cloud Logging. |
| 19 | `bva_ops_telemetry_events` | Operational error & runtime telemetry | PK `id`, `event_type`, `severity`, `payload`, `created_at` | `/api/ops/health` | Operational | Add retention TTL cleanup (e.g., 90 days). |
| 20 | `bva_member_revisions` | Immutable before/after edit snapshots | PK `id`, `membership_code`, `record_version`, `changed_fields`, `actor_staff_id` | `/ops/members/:code/edit` | Audit / PII History | Grows with edits; add FK to `bva_memberships`. |
| 21 | `bva_card_issuances` | Card issuance & reissue history | PK `id`, `membership_code`, `qr_token_version`, `status`, `issued_by` | Registration, `/regenerate-card`, `/qr-action` | Audit / Security | ~1.2× members; add FK to `bva_memberships`. |
| 22 | `bva_qr_verifications` | Public/admin QR verification scans | PK `id`, `membership_code`, `outcome`, `ip_hash`, `verified_at` | `GET /api/memberships/:code`, `/ops/qr/verifications` | Audit / High-Write | **Perf Risk:** Sync write on every public read; async batch + monthly partition in Phase 2. |
| 23 | `bva_events` | Scheduled rallies, sabhas & drives | PK `event_id`, `title`, `venue`, `ward_id`, `status`, `starts_at`, `ends_at` | `/api/event-portal/events`, `/api/ops/events` | Operational | Low growth (hundreds–thousands); add `unique_attendance_count` counter column. |
| 24 | `bva_event_staff_assignments` | Staff-to-event operational assignments | PK `id`, FK `event_id`, `staff_id`, `role` | `/api/ops/events/*` | Operational | Low growth. |
| 25 | `bva_event_attendance` | Deduplicated event check-in records | PK `attendance_id`, FK `event_id`, `membership_code`, UNIQUE `(event_id, membership_code, session_key)` | `/check-in`, `/live`, `/export` | Operational PII Ref | High rally burst growth; add FK to `bva_memberships`; replace `COUNT(DISTINCT)` with counter. |
| 26 | `bva_event_scan_events` | Raw scan attempt log (valid/dup/fail) | PK `id`, FK `event_id`, `scanned_code`, `outcome`, `created_at` | `/check-in`, audit | Audit / High-Write | Monthly partition in Phase 2. |
| 27 | `bva_attendance_corrections` | Admin attendance override log | PK `id`, FK `attendance_id`, `reason`, `actor_staff_id` | `/ops/events/:id/attendance/:aid/correct` | Audit | Low growth. |
| 28 | `bva_export_audit_logs` | Mandatory export governance log | PK `export_id`, `actor_id`, `report_title`, `format`, `record_count`, `filters` | `/export` endpoints, `/ops/exports/audit` | **Security Audit** | Low–moderate growth; retain immutably. |
| 29 | `bva_saved_filter_views` | Saved CRM query presets | PK `view_id`, `staff_id`, `name`, `filter_json` | `/api/ops/filter-views` | Internal Ops | Tiny growth. |
| 30 | `bva_event_organizer_accounts` | Isolated `/event/*` organizer logins | PK `organizer_id`, UNIQUE `username` (×2 dup index!), `password_hash` | `/api/event-portal/auth/*` | **Critical Auth Secret** | Tiny growth; expand to per-volunteer accounts & drop dup index. |
| 31 | `bva_event_organizer_sessions` | Isolated `/event/*` session tokens | PK `session_id`, FK `organizer_id`, UNIQUE `token_hash` (×2 dup index!) | `/api/event-portal/*` | **Critical Auth Token** | Prune expired sessions; drop dup index. |
| 32 | `bva_event_checkin_requests` | Network retry idempotency ledger | PK `client_request_id`, FK `event_id`, `response_json` | `POST /check-in` | Operational | Add 30-day TTL purge job after events close. |
| 33–35 | `users`, `audit_logs`, `cms_records` | Legacy prototype tables (**0 live rows**) | Standard prototype columns (`schema.ts:15-74`) | None (unused in production) | Legacy / Unused | Archive or drop cleanly during Phase 1 DB hygiene. |

---

## PART D — Personal Data Categories & Governing Controls

| Personal Data Category | Stored Columns | Current Storage Protection | Access Control |
|---|---|---|---|
| **Identity & Civil** | `full_name`, `date_of_birth`, `gender`, `mother_tongue` | PostgreSQL TLS + masked by default in `/ops` (`maskDateOfBirth`) | Full view requires `members:reveal_pii` + audit log; **public QR lookup currently leaks `full_name` (Phase 1 fix)** |
| **Contact & Location** | `mobile_number_hash`, `mobile_last4`, `address`, `pin_code`, `residential_ward_id` | Full mobile is `scrypt`-hashed (never stored plaintext); address masked in `/ops` | Personal unlock requires mobile match; admin reveal audited |
| **Biometric / Facial** | `bva_member_photos.data_base64` | EXIF/GPS metadata stripped (`photoSanitizer.ts`) | **Currently public via `/photos/:objectKey` (Phase 1 fix -> signed/gated access)** |
| **Political Affiliation & Attendance** | `bva_memberships`, `bva_event_attendance`, `bva_referral_records` | Encrypted in transit (HTTPS) & managed Cloud SQL encryption at rest | RBAC-gated `/ops` + isolated `/event` + `<5` demographic aggregation threshold; formal Indian DPDP Act 2023 legal review required prior to public campaign. |
