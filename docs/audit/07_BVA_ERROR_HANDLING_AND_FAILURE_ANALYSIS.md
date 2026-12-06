# 07 — BVA Error Handling, Resilience & Failure Mode Analysis

**Audit Basis:** Direct inspection of `src/App.tsx`, `src/db/index.ts`, `src/server/postgresMembershipStore.ts`, `src/server/opsMembersV7Router.ts`, `src/server/eventPortalRouter.ts`, and `api/index.ts`.

---

## 1. Frontend Failure Handling Gaps

1. **No Global React Error Boundary (HIGH):** Only `Bva3DErrorBoundary` exists (wrapping the 3D Whistle canvas). Any unhandled runtime exception in registration, ID card rendering, `/ops`, or `/event/*` will crash the entire React tree to a blank white screen with no recovery button or error telemetry.
2. **Client-Side ID Card Export Fragility (`html2canvas` + `jsPDF`):** Generating an exact `85.60 mm × 53.98 mm` card in-browser depends on `html2canvas` font loading, CORS image decoding, and mobile browser memory. Low-RAM Android browsers (<3 GB) or iOS Safari private mode can fail silently or clip text without structured fallback retry.
3. **No Offline Queue for Event Check-Ins:** While `EventMobileQrScanner` uses `clientRequestId` for idempotent retries on transient drops, there is **no IndexedDB offline queue** — if venue 4G drops completely for 5 minutes, volunteers must manually rescan after signal returns (handled safely via `"Attendance Not Saved — Please Retry"`, which correctly avoids false-positive check-ins).

---

## 2. Backend, Database & Transaction Failure Modes

| Failure Scenario | Current Code Behavior | Risk Level | Required Hardening |
|------------------|-----------------------|------------|--------------------|
| **Cloud SQL Pool Exhaustion (`max_connections=50`)** | `pg.Pool` waits up to `15,000 ms` (`connectionTimeoutMillis`), then throws error -> Express returns `500`/`503`. | **CRITICAL** | Deploy PgBouncer + lower `PG_POOL_MAX` to `5–8` + fast-fail circuit breaker (`connectionTimeoutMillis: 5000`). |
| **PostgreSQL Deadlock (`40P01`) or Serialization Failure (`40001`)** | `postgresMembershipStore.ts:701` explicitly retries **only `23505`** (unique violation). Deadlocks or transient restarts fail immediately to the user. | **MEDIUM** | Add bounded exponential-backoff retry (max 2–3 attempts) for `40P01`, `40001`, and `57P01` on idempotent operations. |
| **Orphan Photo Row on Admin Edit Conflict** | **VERIFIED BUG (`opsMembersV7Router.ts:892-922`):** Inside `db.transaction`, `newPhotoPayload` is inserted into `bva_member_photos` FIRST; if `UPDATE bva_memberships WHERE record_version = current` matches `0` rows, the callback `return null` **commits** the transaction instead of throwing — leaving an orphaned photo row! | **HIGH** | Throw a typed `ConflictError` inside the transaction so PostgreSQL rolls back the photo insert atomically. |
| **Non-Transactional Event Check-In Writes** | `eventPortalRouter.ts:1182-1258` executes `bva_qr_verifications` insert, `bva_event_attendance` insert, `bva_event_scan_events` insert, `COUNT(DISTINCT)`, and `bva_event_checkin_requests` as **5 separate non-transactional queries**. A crash mid-request can record attendance without caching the idempotency response or scan event. | **MEDIUM** | Wrap attendance insert + atomic event counter increment + idempotency record in a single short ACID transaction; emit scan/QR telemetry asynchronously. |
| **Vercel-to-Cloud-Run Proxy Failure (`api/index.ts`)** | Vercel function timeout is `30s` (`vercel.json:7`), payload limit is `4.5 MB`. Cold-start Cloud Run + slow DB query can trigger Vercel `504 Gateway Timeout` even if Cloud SQL eventually commits! | **HIGH** | Keep Cloud Run `min-instances >= 1` (eliminates cold starts); use `Idempotency-Key` on all writes (already implemented on registration & check-in); migrate high-volume API traffic to direct custom domain (`api.bva.org.in`) to bypass Vercel proxy hop. |
| **Partial Photo Upload / Corrupted Base64** | Handled reasonably: `photoSanitizer.ts` validates image bytes before the DB transaction; registration transaction is atomic (all 5 tables commit or roll back together). | **LOW (Current)** / **HIGH (During GCS Migration)** | When migrating to GCS: upload photo to GCS `staging/` prefix -> commit PG row with `gcs_object_path` -> lifecycle rule auto-deletes unreferenced `staging/` objects after 24h (eliminates orphan GCS objects on failed DB commits). |
| **Idle SQL Pool Error (`src/db/index.ts:149`)** | Logs `console.error` without crashing Node process (good), but emits no structured metric/alert to Cloud Monitoring. | **MEDIUM** | Emit structured JSON logs (`severity: ERROR`) with request IDs so Cloud Monitoring triggers immediate Pager/Email/WhatsApp alerts. |
| **Async Repeated-Mobile Flagging (`postgresMembershipStore.ts:687`)** | `.catch(() => {})` silently swallows all errors! If duplicate-mobile flagging fails continuously due to schema/timeout issues, operators will never know. | **MEDIUM** | Replace silent `.catch(() => {})` with structured warning log + failure counter metric. |

---

## 3. Graceful Degradation Checklist

- **Public Website during DB Outage:** Static marketing/leadership pages continue serving from Vercel CDN; registration & verify forms should display a clear bilingual maintenance banner (`"Registration temporarily paused — please retry in a few minutes"`) rather than generic network errors.
- **Database Read-Only / Failover Mode:** Add a feature flag (`MAINTENANCE_READ_ONLY=true`) allowing QR verification and static browsing to remain online while temporarily pausing writes during planned migrations.
- **Structured Observability:** Add a root React `ErrorBoundary` + Sentry / GCP Cloud Error Reporting + correlation `X-Request-ID` propagated from Vercel -> Cloud Run -> PostgreSQL `application_name`.
