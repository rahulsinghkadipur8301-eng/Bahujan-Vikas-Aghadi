# 09 — Analytics, Reporting & Audited Export Capabilities

> **Ethical & Privacy Scope Rule:** All demographic reporting implemented in the BVA Digital Platform is strictly **aggregate operational reporting** protected by a hard small-cell privacy suppression threshold (`< 5`). This codebase does **not** implement — and this audit explicitly does **not** propose — individual-level demographic profiling or political micro-targeting.

---

## 1. Complete Inventory of Actually Implemented Reports

| # | Report Name | Category | Backend Endpoint | Required RBAC Permission | Database Tables Queried | Export Formats | Status |
|---|---|---|---|---|---|---|---|
| 1 | **Executive Operations Overview** | Operational | `GET /api/ops/overview` | `overview:read` | `bva_memberships`, `bva_referral_records`, `bva_duplicate_cases`, `bva_support_cases`, `bva_events` | On-screen KPIs | `IMPLEMENTED / LOCALLY VERIFIED` |
| 2 | **Registration Trend Analytics** | Registration Trends | `GET /api/ops/analytics/registrations` | `overview:read` | `bva_memberships`, `bva_wards`, `bva_referral_records` | On-screen charts/tables | `IMPLEMENTED / LOCALLY VERIFIED` |
| 3 | **Ward Directory Rollup & Ward Detail** | Ward-Level Aggregate | `GET /api/ops/wards/directory`, `GET /api/ops/wards/:wardId/detail` | `wards:read` | `bva_wards`, `bva_localities`, `bva_representatives`, `bva_memberships` | Via Member/Ward export | `IMPLEMENTED / LOCALLY VERIFIED` |
| 4 | **Referral Source & Reconciliation Report** | Referral Summary | `GET /api/ops/referrals`, `GET /api/ops/referral-codes` | `referrals:read` | `bva_referral_codes`, `bva_referral_records`, `bva_representatives`, `bva_named_referral_owners` | On-screen + CSV/XLSX via ops | `IMPLEMENTED / LOCALLY VERIFIED` |
| 5 | **Filtered Master Member Registry Report** | Operational CRM | `POST /api/ops/members/query`, `POST /api/ops/members/export` | `members:list`, `members:export` | `bva_memberships`, `bva_wards`, `bva_referral_records` | **CSV**, **XLSX**, **PDF** | `IMPLEMENTED / LOCALLY VERIFIED` |
| 6 | **Privacy-Protected Demographic Aggregates** | Aggregate Demographics | `POST /api/ops/analytics/demographics`, `POST /api/ops/analytics/demographics/export` | `analytics:demographics` | `bva_memberships`, `bva_wards` | **CSV**, **XLSX**, **PDF** | `IMPLEMENTED / LOCALLY VERIFIED` |
| 7 | **Event Live Attendance & Post-Event Report** | Event Reporting | `GET /api/ops/events/:eventId`, `POST /api/ops/events/:eventId/export`, `GET /api/event-portal/events/:eventId/live`, `POST /api/event-portal/events/:eventId/export` | `events:read` (ops) or Event Organizer session | `bva_events`, `bva_event_attendance`, `bva_event_scan_events`, `bva_memberships` | **CSV**, **XLSX**, **PDF** | `IMPLEMENTED / LOCALLY VERIFIED` |
| 8 | **QR Verification Audit Ledger** | Audit / Security | `GET /api/ops/qr/verifications` | `qr:inspect` | `bva_qr_verifications`, `bva_memberships` | On-screen ledger | `IMPLEMENTED / LOCALLY VERIFIED` |
| 9 | **Export Governance Audit History** | Export Audit | `GET /api/ops/exports/audit` | `audit:read` / `members:export` | `bva_export_audit_logs` | On-screen audit trail | `IMPLEMENTED / LOCALLY VERIFIED` |
| 10 | **Operations Staff Activity Audit Log** | Security Audit | `GET /api/ops/audit-logs` | `audit:read` | `bva_ops_audit_logs` | On-screen append-only log | `IMPLEMENTED / LOCALLY VERIFIED` |

---

## 2. Built-In Privacy Safeguards in Reporting

1. **Small-Locality Privacy Threshold (`SMALL_LOCALITY_PRIVACY_THRESHOLD = 5`):**
   - Implemented in `src/server/opsRbac.ts:254-271` (`applySmallLocalityPrivacyMask()`).
   - Any non-zero aggregate bucket with fewer than `5` members displays **`<5 (Suppressed)`** (`numericValue: null`) so narrow demographic + ward cross-tabs cannot single out individual residents.
2. **Mandatory Export Governance Logging (`bva_export_audit_logs`):**
   - Every download generates a unique `exportId` returned in response header `X-BVA-Export-Id`, embeds requester identity, role, applied filters, record count, Asia/Kolkata (IST) timestamp, and a formal Privacy Notice directly inside the exported file header/Summary sheet, and logs an immutable row in `bva_export_audit_logs`.
3. **Spreadsheet Formula-Injection Defense (`CWE-1236`):**
   - `sanitizeSpreadsheetCell()` (`src/server/exportGenerator.ts:20-35`) neutralizes any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` (even after leading spaces) by prefixing an apostrophe `'`, preventing Excel/Sheets macro/formula execution attacks if a malicious user injects formulas into a registration field. Unit-tested in `src/server/v7FilterAndExport.test.ts`.

---

## 3. Zero-Dependency Export Engine (`src/server/exportGenerator.ts`)

Instead of relying on heavy or vulnerable third-party spreadsheet packages (`xlsx` is **not** installed or imported), the backend implements three pure Node.js generators:

1. **UTF-8 BOM RFC-4180 CSV (`generateCsvExportBuffer`):**
   - Prepends `0xEF 0xBB 0xBF` UTF-8 Byte Order Mark so Microsoft Excel opens Marathi, Hindi, and Gujarati Devanagari text cleanly without mojibake.
   - Includes structured metadata header block before tabular rows.
2. **Standards-Compliant Multi-Sheet OOXML Excel `.xlsx` (`generateXlsxExportBuffer`):**
   - Builds genuine ZIP/DEFLATE archives using Node `zlib.deflateRawSync` + custom CRC-32 table.
   - Outputs at least two formatted sheets: **`Summary`** (metadata, filters, privacy notice, totals) and **`Data`** (plus optional extra sheets), with BVA Deep Navy (`#10285D`) bold white frozen header rows, auto-sized column widths, and full UTF-8 Marathi/Hindi/Gujarati inline strings.
3. **Server-Side Summary PDF (`generateSummaryPdfBuffer`):**
   - Generates multi-page A4 (`595 × 842 pt`) PDF 1.4 documents (~52 lines/page) with page footers and zero native binary dependencies (safe for Cloud Run & serverless runtimes).
   - **Verified Limitation:** Uses built-in Type1 `Courier` / `Courier-Bold` fonts via `toPdfAscii()` (`exportGenerator.ts:407-414`), which replaces non-ASCII Devanagari/Gujarati characters with `?`. **Recommendation:** Clearly disclose that `.xlsx` and `.csv` should be used for full Devanagari/Marathi exports, or embed a Unicode TrueType font (e.g. Noto Sans Devanagari via `pdf-lib` / `pdfkit`) in Phase 2 if full-Devanagari server PDFs are required.

---

## 4. Reporting Performance & Governance Recommendations
- **Phase 1:** Add maximum row limits + high-volume export confirmation/alerting (e.g., >1,000 PII rows triggers security reviewer notification) and ensure PII-bearing exports require verified TOTP MFA.
- **Phase 2 (10L–35L Scale):** Route heavy analytical `GROUP BY` queries and bulk exports to a dedicated **Cloud SQL Read Replica** (or asynchronous background export job writing signed temporary files to private GCS) so large admin reports never degrade live citizen registrations or rally QR check-ins.
