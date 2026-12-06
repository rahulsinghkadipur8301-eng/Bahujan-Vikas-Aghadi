# 08 — Event Management & Mobile QR Attendance System (`/event/*`)

> **Verification Status:** `IMPLEMENTED / LOCALLY VERIFIED` across `src/views/EventPortalView.tsx` (lazy-loaded), 6 specialized modules in `src/components/event-portal/`, `src/server/eventPortalRouter.ts` (`11` endpoints), and `src/server/opsEventsV7Router.ts` (`7` endpoints) — thoroughly unit-tested by `src/server/eventPortal.test.ts` and `src/server/v7Workflows.test.ts`. **Physical field testing on real iPhones and budget Android phones under rally 4G congestion is NOT YET EXECUTED.**

---

## 1. Security Isolation Architecture (Why `/event` Is Separate From `/ops`)

At rallies, ward sabhas, and community drives, dozens of volunteers may scan QR membership cards on personal smartphones. Granting those volunteers full `/ops` CRM access would expose the entire citizen membership database. The platform deliberately isolates event operations into a **separate security domain**:

- **Separate Route Shell:** `/event/*` (`EventPortalView.tsx`) lazy-loads independently from the public site and never mounts `/ops` components or 3D WebGL scenes.
- **Separate Account & Session Tables:** Uses `bva_event_organizer_accounts` and `bva_event_organizer_sessions` with dedicated cookie names and `requireEventOrganizer` middleware (`eventPortalAuth.ts`). An event organizer cookie **cannot** authenticate against `/api/ops/*` (`eventPortal.test.ts` verifies privilege boundary).
- **CSRF Protection:** State-changing endpoints (`/auth/logout`, `/events`, `/check-in`, `/export`) validate `requireCsrfSafe` origin checks.
- **Known Auth Limitation (HIGH — Phase 1 Hardening Item):** Currently provisioned around a single shared organizer credential (`EVENT_ORGANIZER_USERNAME` / `EVENT_ORGANIZER_PASSWORD` or single DB row) without MFA. For multi-gate rallies, this must be upgraded to **per-volunteer or short-lived event-scoped scanner tokens** issued from `/ops` with instant per-device revocation and optional restriction on remote `manual_code` entry.

---

## 2. Complete 6-Screen Mobile-First Workflow (`EventPortalView.tsx`)

| Screen | Route | Component | Capabilities |
|---|---|---|---|
| **1. Login / First Setup** | `/event/login` | `EventPortalLogin.tsx` | Clean mobile login, initial organizer setup if unconfigured, clear 401 session-expired banner (`onEventPortalAuthExpired`). |
| **2. Event Dashboard** | `/event` | `EventPortalDashboard.tsx` | Lists scheduled, open, and closed events with quick-launch buttons (`Start Scanning`, `Live Attendance`, `Edit Event`, `Create Event`), credential rotation option, and logout. |
| **3. Create Event** | `/event/create` | `EventPortalForm.tsx` (`mode="create"`) | Event title, venue/location, ward scope, date/time window, check-in status (`scheduled` / `open` / `closed`), and direct "Create & Start Scanning" flow (`POST /api/event-portal/events`). |
| **4. Edit Event** | `/event/:id/edit` | `EventPortalForm.tsx` (`mode="edit"`) | Update venue, schedule, or open/close check-in window (`PATCH /api/event-portal/events/:eventId`). |
| **5. Mobile QR Scanner** | `/event/:id/scan` | `EventMobileQrScanner.tsx` (lazy) | Full mobile rear-camera QR scanner, manual `BVA-XXXXX` entry fallback, photo-capture fallback, instant pass/duplicate/invalid feedback banners, live running count, and offline warning banner (`navigator.onLine`). |
| **6. Live Attendance & Export** | `/event/:id/attendance` | `EventLiveAttendanceView.tsx` (lazy) | Live total unique check-ins, chronological attendee list, search/review, and direct CSV/XLSX/PDF report download (`GET /live`, `POST /export`). |

---

## 3. Smartphone Camera & Scanner Engineering (`EventMobileQrScanner.tsx`)

| Technical Requirement | Implemented Mechanism | Code Evidence |
|---|---|---|
| **Rear Camera Selection** | Requests `navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } })` with graceful fallback to `{ video: true }`. | `EventMobileQrScanner.tsx:458-488` |
| **iOS Safari Compatibility** | Sets `videoRef.current.playsInline = true` and `<video playsInline ...>` so iPhone Safari renders inline instead of hijacking fullscreen player. | `EventMobileQrScanner.tsx:528, 806` |
| **Dual Decoding Pipeline** | 1st pass: hardware-accelerated `window.BarcodeDetector({ formats: ['qr_code'] })` (Chrome Android / modern WebKit); 2nd pass: universal `jsQR` (`1.4.0`) canvas decoder (iPhone Safari & older Android). | `EventMobileQrScanner.tsx:178-179, 375-395` |
| **Camera Fallback (Low-Permission / Older Devices)** | Includes native `<input type="file" accept="image/*" capture="environment" />` snapshot decode plus manual `BVA-XXXXX` code input. | `EventMobileQrScanner.tsx:959` |
| **Camera Stream Teardown** | Explicitly calls `track.stop()` on every `MediaStreamTrack` during pause/unmount to avoid leaving phone camera LEDs active or leaking battery. | `EventMobileQrScanner.tsx:237` |
| **Offline Honesty** | Tracks `window` `online`/`offline` events and renders an explicit amber warning banner: *"Offline — Check-ins require internet connection to save."* (No silent lost check-ins). | `EventPortalView.tsx:82-91, 244-252` |

---

## 4. Atomic Duplicate Prevention & Multi-Scanner Concurrency

- **Idempotent Network Retries (`bva_event_checkin_requests`):** Every scan generates a unique `clientRequestId` (`EventMobileQrScanner.tsx:295`). If flaky rally 4G drops the HTTP response and the phone retries, the backend replays the exact recorded outcome rather than throwing a false error.
- **Database-Level Atomic Deduplication:** `bva_event_attendance` enforces a unique constraint on `(event_id, membership_code, session_key)`. Concurrent scans of the same member at two gates simultaneously execute `INSERT ... ON CONFLICT DO NOTHING`:
  - Gate 1 receives **`checked_in`** (HTTP 200/201 — green confirmation).
  - Gate 2 receives **`already_checked_in`** (amber duplicate warning with original check-in timestamp) — zero duplicate attendance rows ever created.
- **Membership Validity Checks:** Rejects unknown codes (`not_found`), cancelled/inactive memberships, or revoked cards, and records every scan attempt (valid, duplicate, rejected) in `bva_event_scan_events` for post-event audit.
- **Admin Attendance Corrections (Only in `/ops`):** Authorized `/ops` managers can record manual attendance corrections via `POST /api/ops/events/:eventId/attendance/:attendanceId/correct`, logged immutably in `bva_attendance_corrections`.

---

## 5. Known Event System Bottlenecks & Required Upgrades
1. **Per-Scan `COUNT(DISTINCT)` Bottleneck:** Currently `eventPortalRouter.ts` executes `SELECT COUNT(DISTINCT membership_code) FROM bva_event_attendance WHERE event_id = $1` on every scan (`docs/audit/04`). Fine for events up to a few thousand attendees, **but** at 50,000+ rally attendees with 100+ simultaneous phones scanning, this must switch to an atomic counter column (`bva_events.unique_attendance_count`) incremented only on fresh inserts (or Redis `INCR`).
2. **Unsigned QR Cards:** Until cryptographic QR signatures (`SEC-02`) are added in Phase 1, a copied/photographed QR code passes scan validation unless the gate volunteer visually verifies the member's face photo on screen.
3. **Bundle Coupling:** Although `EventPortalView` (`57 kB`) and `EventMobileQrScanner` (`28 kB`) are cleanly code-split, they currently load *after* the eager `4.29 MB` main JS bundle! Code-splitting Three.js and `/ops` in Phase 1 will cut volunteer scanner startup time dramatically on congested rally mobile networks.
4. **Unmaintained `jsQR` Library:** `jsqr@1.4.0` has not been updated recently; consider evaluating `zxing-wasm` or `html5-qrcode` in Phase 2 while retaining `BarcodeDetector` primary decoding.
