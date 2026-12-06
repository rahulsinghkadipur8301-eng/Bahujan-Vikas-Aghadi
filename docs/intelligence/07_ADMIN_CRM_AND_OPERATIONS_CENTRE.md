# 07 — Administrative CRM & Operations Centre (`/ops`)

> **Verification Status:** `IMPLEMENTED / LOCALLY VERIFIED` across `src/views/OperationsCentreView.tsx`, 13 modular panels in `src/components/ops/`, and 5 backend Express routers (`opsRouter.ts`, `opsMembersV7Router.ts`, `opsWardsV7Router.ts`, `opsAnalyticsV7Router.ts`, `opsEventsV7Router.ts` — **50 protected endpoints**). Zero personal emails or credentials are disclosed in this report.

---

## 1. Staff Authentication, Session Security & MFA

- **Entry Route:** `/ops` (and aliases `/operations`, `/ops-centre`, `/admin` resolved via `dossierRules.ts:137-139`).
- **Bootstrap Flow:** `GET /api/ops/bootstrap-status` detects whether an initial `system_owner` exists; `POST /api/ops/auth/claim-owner` allows one-time owner creation on an empty database (must be permanently disabled/guarded in production once bootstrapped).
- **Password Cryptography (`src/server/opsCrypto.ts`):**
  - Enforces minimum 12-character complexity (uppercase, lowercase, digit, max 128 chars).
  - Hashes with `crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })` and constant-time `crypto.timingSafeEqual`.
- **Sessions:** `bva_ops_<32-byte-random>` token stored exclusively as a `SHA-256` hash inside `bva_staff_sessions`, delivered to the browser in an `HttpOnly`, `SameSite` cookie; supports instant remote session revocation (`POST /api/ops/staff/sessions/:sessionId/revoke`).
- **RFC-6238 TOTP MFA (`opsCrypto.ts:61-172`):**
  - Pure Node.js `crypto` implementation (6-digit, 30-second step, `±1` step clock-drift window, standard `otpauth://totp/...` QR provisioning URI).
  - TOTP secrets encrypted at rest using **AES-256-GCM** (`gcm1:<iv>:<tag>:<ciphertext>`).
  - **Known Critical/High Risks:** (1) `getMasterKeyMaterial()` falls back to `SQL_PASSWORD` or ephemeral random bytes if `OPS_MASTER_SECRET` is missing — must fail-closed in production! (2) Existing audit verified one `system_owner` account in the dev DB currently has `mfa_enabled = false` — mandatory MFA enrollment on first login must be enforced for all privileged roles before production.

---

## 2. Seven-Role RBAC Hierarchy & 28 Fine-Grained Permissions (`src/server/opsRbac.ts`)

Every `/api/ops/*` route passes through server-side `requireVerifiedStaff` + `requirePermission('<perm>')` middleware (never UI-only hiding).

| Role Key | Display Title (EN / MR) | Core Scope | Permission Count (of 28) |
|---|---|---|---|
| `system_owner` | System Owner / प्रणाली मालक | Full governance, staff & role management, session revocation, security & ops oversight | **28 / 28** |
| `ops_manager` | Membership Operations Manager / सदस्यत्व व्यवस्थापन प्रमुख | Member editing, PII reveal, QR/card reissue, cancellations, exports, duplicates, support, events, referrals | **24 / 28** (no `staff:*`, no `wards:manage`, no `reps:manage`) |
| `ward_coordinator` | Ward Records Coordinator / प्रभाग नोंद समन्वयक | Ward directory management, ward corrections, member list/export, aggregate analytics, events | **13 / 28** (no PII reveal, no member cancel/edit) |
| `rep_coordinator` | Representative Records Coordinator / प्रतिनिधी नोंद समन्वयक | Nagarsevak/representative records, `BVA-XXXXX` & named referral code lifecycle, event check-in | **8 / 28** (no member PII or bulk export) |
| `support_agent` | Member Support Agent / सदस्य सहाय्य अधिकारी | Exact-code member lookup, support cases, approved detail edits & QR/card help | **12 / 28** (no bulk member listing or export!) |
| `security_reviewer` | Security & Privacy Reviewer / सुरक्षा व गोपनीयता समीक्षक | Read-only oversight across audit logs, staff list, QR inspections, duplicates, support, health | **13 / 28** (strictly read-only — zero write/export) |
| `tech_operator` | Technical Operator / तांत्रिक परिचालक | System health diagnostics, PostgreSQL connectivity, telemetry, QR/card technical checks | **5 / 28** (zero PII reveal or member listing) |

---

## 3. Complete 15-Tab Operations Centre Inventory (`OperationsCentreView.tsx`)

| # | Tab ID | UI Component | Primary Capabilities & Backend Endpoints |
|---|---|---|---|
| 1 | `overview` | `OpsOverviewPanel.tsx` | Live KPI dashboard: total/active/cancelled members, recent registrations, enrollment source reconciliation, quick navigation (`GET /api/ops/overview`). |
| 2 | `records` | `OpsMasterMembersPanel.tsx` + `OpsFilterBuilder.tsx` + `OpsMemberProfileDrawer.tsx` | Master member query (`POST /members/query`), multi-facet filter builder, saved filter views (`GET/POST/DELETE /filter-views`), masked PII view with audited reveal (`POST /reveal-pii`), member detail editing (`PATCH /edit`) with revision history (`bva_member_revisions`), card regeneration, cancellation, and audited CSV/XLSX/PDF export (`POST /members/export`). |
| 3 | `cards` | `OpsMembersPanel.tsx` | Exact-code member lookup (`GET /members/lookup`), QR status inspection, card reissue/revocation (`POST /qr-action`, `POST /regenerate-card`). |
| 4 | `wards` | `OpsWardDirectoryPanel.tsx` | Interactive 19-ward directory rollup (`GET /wards/directory`), ward detail drill-down (`GET /wards/:wardId/detail`), create/update ward records (`POST /wards`), member ward reassignment (`POST /correct-ward`). |
| 5 | `analytics` | `OpsAnalyticsV7Panel.tsx` | Registration trends (`GET /analytics/registrations`), privacy-protected aggregate demographic breakdowns (`POST /analytics/demographics` with `<5` suppression), and audited demographic report exports. |
| 6 | `events` | `OpsEventsPanel.tsx` | Full event management inside `/ops`: create/edit/open/close events, in-CRM QR check-in, audited attendance corrections (`POST /attendance/:id/correct`), and multi-format attendance exports. |
| 7 | `qr_history` | `OpsQrAndExportsPanel.tsx` | Chronological log of public/admin QR verification scans (`GET /qr/verifications`). |
| 8 | `exports` | `OpsQrAndExportsPanel.tsx` | Complete export governance ledger (`GET /exports/audit`) showing Export ID, requester, role, applied filters, row count, and IST timestamp. |
| 9 | `representatives` | `OpsWardsAndRepsPanel.tsx` | Register and manage elected Nagarsevaks / authorized ward representatives (`GET/POST /representatives`, `PATCH /:repId/status`). |
| 10 | `referral_codes` | `OpsReferralRegistryPanel.tsx` | Global `bva_referral_codes` search & lifecycle management: create named referral owners (`BVA-XXX`/`BVA-XXXX`), suspend/reactivate, or replace codes. |
| 11 | `referrals` | `OpsWardsAndRepsPanel.tsx` | Enrollment attribution ledger & audited source corrections (`GET /referrals`, `PATCH /referrals/:id/correct`). |
| 12 | `duplicates` | `OpsGovernancePanel.tsx` | Suspected duplicate registration review queue (`GET /duplicates`, `PATCH /duplicates/:caseNumber`: `pending`, `distinct_confirmed`, `clarification_requested`, `duplicate_resolved`). |
| 13 | `support` | `OpsGovernancePanel.tsx` | 10-category citizen helpdesk ticketing (`lost_card_or_number`, `qr_lookup_failure`, `photo_reupload_request`, `name_or_address_correction`, `wrong_ward_correction`, `language_change`, `referral_code_issue`, `duplicate_registration_help`, `membership_cancellation_request`, `privacy_data_request`) across 5 ticket statuses. |
| 14 | `staff_audit` | `OpsGovernancePanel.tsx` | Create/disable staff accounts (`GET/POST/PATCH /staff`), revoke active sessions, inspect append-only `bva_ops_audit_logs` (`GET /audit-logs`). |
| 15 | `health` | `OpsGovernancePanel.tsx` | Live PostgreSQL connectivity diagnostics, runtime collision/replay counters, and ops telemetry (`GET /health`). |

---

## 4. Known CRM Limitations & Phase 1 Hardening Items
1. **Unconditional Optimistic Locking:** Enforce `expectedRecordVersion` on every `PATCH /members/:code/edit` so two operators editing the same record simultaneously cannot overwrite each other silently; fix the orphan photo insert edge case noted in `docs/audit/14` (`opsMembersV7Router.ts:892-922`).
2. **Export Governance Caps:** Add configurable row caps (e.g. dual-approval or warning above 1,000 PII rows) and stream audit logs to immutable GCP Cloud Logging.
3. **CSRF Origin Protection:** Extend `requireCsrfSafe` origin checks (already present on `/api/event-portal/*`) uniformly to all `/api/ops/*` mutating routes.
4. **Search Scalability (Phase 2):** `POST /members/query` currently uses `ILIKE '%search%'` + `OFFSET` pagination, which works smoothly up to ~1–2 lakh rows but requires `pg_trgm` GIN indexes + cursor/keyset pagination before 10L–35L scale.
5. **Mobile Table Ergonomics:** `/ops` is rich on desktop/tablet; small phones (`360px–390px`) benefit from responsive card-row views for member search results.
