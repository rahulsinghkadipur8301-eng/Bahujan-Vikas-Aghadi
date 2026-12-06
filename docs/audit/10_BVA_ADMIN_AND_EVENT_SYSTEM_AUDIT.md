# 10 — BVA Administration Portal (`/ops`) & Mobile Event Attendance System (`/event/*`) Audit

**Audit Basis:** Direct inspection of `src/server/opsRouter.ts`, `src/server/opsMembersV7Router.ts`, `src/server/opsEventsV7Router.ts`, `src/server/opsAnalyticsV7Router.ts`, `src/server/eventPortalRouter.ts`, `src/components/EventPortalView.tsx`, `src/components/EventMobileQrScanner.tsx`, and live DB records.

---

## 1. Administrative Operations Portal (`/ops`) Audit

### Strengths Verified in Code
- **Granular RBAC Matrix:** Separate permissions (`overview:read`, `members:lookup`, `members:edit_details`, `members:cancel`, `wards:correct_member_ward`, `referrals:read`, `duplicates:read`, `support:read`, `staff:read`, `audit:read`) enforced server-side via `requireVerifiedStaff` + `requirePermission(...)`.
- **Mandatory Edit Governance:** `PATCH /api/ops/members/:code/edit` requires a `>= 5`-char administrative reason (`REASON_REQUIRED`), records full field-level `previousJson`/`updatedJson` diffs in `bva_member_revisions`, logs ward changes in `bva_ward_corrections`, increments `cardVersion` in `bva_card_issuances` when card-visible fields change, and logs to `bva_ops_audit_logs`.
- **Privacy-Preserving Mobile Updates:** Mobile edits hash via `scrypt` and store only `mobileLast4` in diffs (`maskMobileLast4`).

### Verified Defects & Concurrency Bugs in `/ops`
1. **Optional Optimistic Locking (`opsMembersV7Router.ts:564-594`):** `expectedRecordVersion` is checked ONLY when provided by the client (`expectedRecordVersion !== null`). If a stale client omits `expectedRecordVersion`, line 910 checks `record_version = current.recordVersion` (freshly fetched at line 577), which prevents microsecond races but **does NOT prevent two admins from overwriting each other's browser edits**. **Fix:** Make `expectedRecordVersion` strictly required (`400` if omitted) on all edit endpoints.
2. **Orphan Photo Commit Bug (`opsMembersV7Router.ts:892-922`):** If an admin uploads a replacement photo and hits a concurrent `record_version` mismatch (`resRows.length === 0`), `return null` exits `db.transaction` **without throwing**, causing Drizzle/Postgres to **COMMIT** the newly inserted `bva_member_photos` row as an orphan! **Fix:** Throw a conflict error inside `db.transaction` so the entire transaction rolls back cleanly.
3. **Incomplete Owner MFA (Live DB):** `bva_staff_accounts` has 2 `system_owner` records: `ayushsingh1356ma@gmail.com` (`mfa_enabled = true`) and `veerthakurma2002@gmail.com` (`mfa_enabled = false`). **Fix:** Enforce MFA setup before granting any `/ops` access.
4. **Admin Search & Export Collapse at 35 Lakh Rows:** `opsMembersV7Router.ts:149-158` uses leading-wildcard `ILIKE '%search%'` + `OFFSET` pagination -> full table scan & timeout at 35L rows. CSV exports also need streaming (`COPY` / cursor streaming) + row caps + watermarked audit alerts to prevent Cloud Run OOM crashes or silent PII exfiltration.
5. **Cross-Admin Data Synchronization:** Currently broken across environments (Vercel -> Neon vs AI Studio -> Cloud SQL). Once unified on Cloud Run + original Cloud SQL, all admins share immediate read-after-write consistency on the primary DB.

---

## 2. Mobile Event Attendance Portal (`/event/*`) Audit

### Strengths Verified in Code
- **Prominent Public Access Entry:** `Event QR Scanner` button placed directly above `Restricted Access` on desktop and mobile navigation, routing cleanly to `/event/login` without altering unrelated nav items.
- **Database-Enforced Duplicate Check-In Prevention (`eventPortalRouter.ts:1191-1210`):** Uses PostgreSQL atomic `INSERT INTO bva_event_attendance ... ON CONFLICT (event_id, membership_code, session_key) DO NOTHING RETURNING *`. Even if two volunteer phones scan the exact same member card in the exact same millisecond, PostgreSQL guarantees **exactly 1 unique check-in** and returns `"Already Checked In"` with the original IST timestamp to the second phone.
- **Idempotent Retry Cache (`bva_event_checkin_requests`):** Clients send `clientRequestId`; network timeouts/retries replay the original check-in outcome without double counting.
- **Honest Failure Messaging:** Catch block returns `503` with `"Attendance Not Saved — Please Retry"` (never fakes local success).
- **Separate Privilege Boundary:** Event organizer sessions (`bva_event_organizer_sessions`) cannot access `/api/ops/*` staff administration routes.

### Critical Gaps in Event Attendance System
1. **Single Shared Event Organizer Account Without MFA (HIGH):** All gate volunteers share one username/password in `bva_event_organizer_accounts`. There is no way to trace *which* volunteer checked in a member, nor revoke one lost phone without kicking out every gate volunteer mid-rally.
2. **Unsigned QR Codes + Unchecked `manual_code` Fraud (CRITICAL):** Because QR codes lack a cryptographic signature and `manual_code` entry accepts any typed `BVA-XXXXX` string, a rogue volunteer or leaked organizer login can inflate rally attendance remotely without members physically attending. **Fix:** Require signed QR tokens for QR mode, display member's photograph on the volunteer's screen on every scan, and make `manual_code` toggleable per-event (disabled or supervisor-PIN-gated by default).
3. **`COUNT(DISTINCT membership_code)` Bottleneck on Every Scan (`eventPortalRouter.ts:1032-1045`):** Executed on **every** scan (including invalid/duplicate scans). At a 50,000-person rally with 200 phones scanning, this creates massive read/CPU contention. **Fix:** Maintain a denormalized atomic counter (`bva_events.unique_attendance_count`) updated ONLY on new check-in inserts (or Redis `INCR`).
4. **Non-Transactional Check-In Side Effects:** `bva_qr_verifications`, `bva_event_attendance`, `bva_event_scan_events`, and `bva_event_checkin_requests` execute outside a single transaction. Wrap core attendance + counter + idempotency in one short transaction.
5. **Real-Device iOS Safari & Budget Android Compatibility (`NOT TESTED`):**
   - `jsQR@1.4.0` (unmaintained since 2021) runs pure-JS frame decoding on the main thread, which can drain battery and lag on ₹8,000–₹12,000 Android phones under sunlight/glare.
   - iOS Safari requires `playsInline`, `muted`, HTTPS origin, and user-gesture-initiated `getUserMedia({ video: { facingMode: 'environment' } })`, plus graceful handling when iOS backgrounds/resumes Safari (camera stream goes black and must auto-reacquire).
   - **Action:** Test physically on iPhone Safari (iOS 17/18) and budget Android Chrome (4G, outdoor sunlight, 2-hour battery test), and upgrade decoder to native `BarcodeDetector` API with `zxing-wasm` fallback.
