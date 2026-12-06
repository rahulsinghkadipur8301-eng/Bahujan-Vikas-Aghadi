# 03 — BVA System Architecture & Split-Brain Deployment Audit

**Audit Purpose:** Distinguish the **actual live production state** from the **proposed/uncommitted architecture** in the workspace, verify database source of truth, and document all 9 critical system and data flows.

---

## 1. Actual Live State vs. Proposed Architecture (Critical Split-Brain Finding)

### Verified Live State (As of December 2, 2026)
- **Live Vercel Site (`https://bahujan-vikas-aghadi.vercel.app/`):**
  - Still runs a **prior deployment** connected to a separate **Neon PostgreSQL** database.
  - Live probe proof: `GET /api/memberships/BVA-1P22N` -> `404`; `GET /api/health` -> `404`; `GET /api/event-portal/auth/status` -> `needsSetup: true`.
- **AI Studio Development Server (`http://localhost:3000`):**
  - Connects via Unix socket (`provider=google_cloud_sql`, `transport=unix_socket`) to the **original Google Cloud SQL PostgreSQL 18.6** database (`cloud_sql_development_database`).
  - Live probe proof: `GET /api/memberships/BVA-1P22N` -> `200` (Hitendra Thakur, 31,536-byte JPEG photo intact), 2 `system_owner` staff accounts, 1 event organizer account, 19 wards, 94 localities.
- **Proposed Unified Cloud Run Architecture (In Workspace Only — NOT DEPLOYED):**
  - `Dockerfile`, `api/index.ts` (`createVercelCloudRunProxyHandler()`), and `src/server/cloudRunSecurity.ts` exist in code to route all Vercel `/api/*` requests to a shared Google Cloud Run API connected to the ONE original Cloud SQL database.
  - **Missing Cloud Verification (`UNKNOWN`):** Cloud Run service URL, IAM invoker policy, Cloud SQL instance connection name, GCP region, VPC connector, and Vercel `CLOUD_RUN_API_URL` environment variable cannot be inspected from inside the sandbox.

---

## 2. Architecture & Data-Flow Diagrams (9 Mandatory Flows)

### Diagram 1 — Current Split-Brain Topology (Actual Today)
```
  [Public Users / Admins]                     [Developer in AI Studio]
            |                                            |
            v                                            v
  Vercel CDN + Old Serverless API            Local Express + Vite (:3000)
  (bahujan-vikas-aghadi.vercel.app)                      |
            |                                            | Unix Socket (IAM mTLS)
            v                                            v
  [Neon PostgreSQL — SEPARATE DB]       [Original Google Cloud SQL PG 18.6]
  - Missing BVA-1P22N                   - Contains BVA-1P22N + Photo
  - Separate organizer/staff state      - Contains 2 Owners + 1 Organizer
  >>> RISK: SPLIT-BRAIN DATA LOSS <<<
```

### Diagram 2 — Target Unified Production Topology (Proposed + Recommended 35L Upgrades)
```
  [Citizens / Admins / Mobile Event Scanners]
                      |
                      v
     [Vercel Edge CDN — Static SPA Only]
     (HTML/CSS/Split JS; Media -> Cloud CDN/GCS)
                      |
      HTTPS /api/* (or Direct Custom API Domain: api.bva.org.in)
                      v
     [Google Cloud Armor WAF + Turnstile Verification]
                      |
                      v
     [Google Cloud Run — Unified Express API (Stateless)]
       |              |                  |
       |              |                  +---> [Memorystore Redis]
       |              |                        (Distributed Rate Limits,
       |              |                         Event Counters, Hot Cache)
       |              |
       |              +---> [Private Google Cloud Storage (GCS)]
       |                    (Member JPEG Photos via Short-Lived Signed URLs)
       |
       +---> [PgBouncer / Cloud SQL Pooler]
                      |
                      v
     [Google Cloud SQL PostgreSQL 18 (Regional HA Primary)]
       |                                 |
       +---> [Read Replica]              +---> [Automated Backups + PITR + Cross-Region Export]
             (Analytics / Exports)
```

### Diagram 3 — Citizen Membership Registration Flow
```
Browser Form -> Client Photo Crop/Compress -> POST /api/memberships (Idempotency-Key)
  -> [MISSING: Turnstile/CAPTCHA] -> In-Memory Rate Limit -> Input + Photo Sanitizer (<=450KB)
  -> Ward/Locality Resolution + Referral Validation
  -> PostgreSQL ACID Transaction (5 inserts, up to 8 code collision retries):
       1. bva_referral_codes (global uniqueness)
       2. bva_member_photos (CURRENT: Base64 TEXT in PG -> TARGET: Private GCS)
       3. bva_memberships (BVA-XXXXX)
       4. bva_card_issuances (v1)
       5. bva_referral_records (if referred)
  -> Async non-blocking repeated-mobile detector -> Returns Personal Record + HMAC Access Token
  -> Client renders ISO ID-1 (85.60x53.98 mm) Card via html2canvas + jsPDF
```

### Diagram 4 — Public QR Verification Flow
```
QR Code Scan (/verify/BVA-XXXXX) -> GET /api/memberships/BVA-XXXXX
  -> [NO AUTH / NO CRYPTOGRAPHIC QR SIGNATURE]
  -> Rate Limit (in-memory) -> SELECT bva_memberships + bva_member_photos
  -> Synchronous INSERT INTO bva_qr_verifications (write on every public read!)
  -> Returns Public Card JSON (Name, Ward, Locality, Photo Data URL, Status)
```

### Diagram 5 — Admin Operations (`/ops`) Auth & Edit Flow
```
Staff Browser (/ops) -> POST /api/ops/auth/login (Email + Password, scrypt verify)
  -> If MFA enabled -> POST /api/ops/auth/verify-mfa (TOTP decrypted via AES-256-GCM)
  -> Issues HttpOnly Cookie (SHA-256 hashed in bva_staff_sessions)
  -> RBAC Permission Check (requirePermission)
  -> PATCH /api/ops/members/:code/edit -> Optional expectedRecordVersion check
  -> Transaction: Insert Photo (if changed) -> UPDATE WHERE record_version = current
  -> Insert bva_member_revisions + bva_ward_corrections + bva_card_issuances + bva_ops_audit_logs
```

### Diagram 6 — Mobile Event Attendance Portal (`/event/*`) Flow
```
Volunteer Phone -> /event/login -> POST /api/event-portal/auth/login (Single Shared Account, NO MFA)
  -> HttpOnly Cookie (bva_event_organizer_sessions) + CSRF origin check
  -> Select/Create Event -> Camera Stream (getUserMedia) -> jsQR Canvas Frame Decode
  -> POST /api/event-portal/events/:id/check-in (with clientRequestId)
     1. Idempotency lookup (bva_event_checkin_requests)
     2. Validate BVA-XXXXX against bva_memberships (active check)
     3. INSERT bva_qr_verifications
     4. Atomic INSERT bva_event_attendance ... ON CONFLICT DO NOTHING (event_id, membership_code, session_key)
     5. INSERT bva_event_scan_events
     6. SELECT COUNT(DISTINCT membership_code) [BOTTLENECK on every scan!]
     7. Persist idempotent response -> Return audio/haptic status + totalAttendance
```

### Diagram 7 — Vercel-to-Cloud-Run Proxy Boundary (`api/index.ts`)
```
Client -> Vercel Serverless Function (api/index.ts, maxDuration: 30s)
       -> createVercelCloudRunProxyHandler() (src/server/cloudRunSecurity.ts)
       -> Forwards Method, Headers, Cookies, Body + X-BVA-Proxy-Secret (if set)
       -> Google Cloud Run Express Server -> Unix Socket -> Cloud SQL
  NOTE: Double-hop adds latency, Vercel function invocation billing, and 4.5 MB Vercel body limit.
  At high scale (10L–35L), use a direct custom API domain (api.bva.org.in -> Cloud Run/LB) to eliminate the Vercel proxy hop!
```

### Diagram 8 — Ward & Locality Geo-Resolution Flow
```
Registration / Ward Lookup -> POST /api/memberships/suggest-wards
  -> Queries seeded canonical tables:
     bva_municipal_jurisdictions (1) -> bva_towns_stations (4)
     -> bva_wards (19) <-> bva_ward_locality_relations (168) <-> bva_localities (94)
     -> bva_locality_aliases (295 English/Marathi/PIN aliases)
  -> Ranked ward suggestions (primary vs boundary/neighboring honest flags)
```

### Diagram 9 — Failure & Blast-Radius Boundary Map
```
[Static Frontend on Vercel CDN]  <-- Survives API/DB outage (cached edge assets)
              |
[Vercel Proxy Function]          <-- 30s timeout; 4.5MB payload limit; proxy failure = 502/504
              |
[Cloud Run API Instances]        <-- Stateless EXCEPT in-memory rate limiters (reset on scale/restart)
              |
[Cloud SQL PG 18 (50 max conns)] <-- SINGLE POINT OF FAILURE today (no verified HA/replica/PgBouncer)
```

---

## 3. External Dependencies & Vendor Coupling

| External Dependency | Role | Failure Impact | Lock-in / Mitigation |
|---------------------|------|----------------|----------------------|
| **Google Cloud SQL** | Authoritative PostgreSQL | Full dynamic app outage | Standard PostgreSQL 18; portable via `pg_dump`/logical replication. |
| **Google Cloud Run** | API compute (planned) | Full API outage | Standard OCI `Dockerfile`; portable to any container host. |
| **Vercel** | SPA hosting & `/api/*` proxy | Full site outage | Standard Vite static build (`dist/`); portable to Cloud Storage + Cloud CDN / Cloudflare Pages. |
| **Firebase Auth / Admin** | Optional citizen token verification | Minor (staff & event portals use PG sessions) | Decoupled from core staff/event auth. |
| **Neon PostgreSQL** | Legacy live Vercel DB | Active split-brain risk | Decommission after Cloud Run cutover verification. |
