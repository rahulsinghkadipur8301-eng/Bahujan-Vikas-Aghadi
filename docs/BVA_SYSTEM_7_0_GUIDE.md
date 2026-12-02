# BVA Membership Management System 7.0 — Operations, Privacy & Deployment Guide

## 1. System Overview
BVA Membership Management System 7.0 extends the existing Bahujan Vikas Aghadi (BVA) website and Operations Centre (`/ops`) with zero data loss and full backward compatibility for existing membership cards, QR URLs (`/?card=BVA-XXXXX#bva-membership`), and staff accounts.

### Core Modules
1. **Public Registration & Verification**: Optional **Gender** and searchable **Mother Tongue** fields with explicit voluntary privacy notice (never rendered on cards or public QR verification pages). Public QR verification displays clear `Valid` / `Revoked` / `Inactive` / `Invalid` status and a working **Back** button without recording event attendance.
2. **Master Membership Directory (`/ops/records`)**: Sticky-header spreadsheet table with pagination, sorting, configurable column picker, visual nested AND/OR filter builder, saved views, CSV/XLSX audited exports, and persistent filter/page state when opening/closing Member Profiles.
3. **Complete 7-Tab Member Profile & Audited Edit**: View Personal Info, live Membership Card (with PNG/PDF Print/Download & Regenerate), Registration History, Edit History, QR Verification Log, Event Attendance, and Admin Audit. All edits enforce optimistic concurrency (`409 Conflict` protection), require an audit reason, write immutable `bva_member_revisions`, and preserve permanent `BVA-XXXXX` IDs.
4. **Clickable Ward Directory (`/ops/wards` & `/ops/wards/:wardId`)**: Displays all verified VVCMC wards with IST Today / Yesterday / Week / Month / Total / Active / Inactive counts. Clicking any ward opens a dedicated Ward Detail dashboard with Back navigation, Breadcrumbs, Member Records, Registration History, `<5` Suppressed Statistics, and Ward Reports.
5. **Registration Statistics & Privacy-Protected Demographic Analytics (`/ops/analytics`)**:
   - IST (`Asia/Kolkata`) date-wise KPIs, selected month picker, custom date range, daily/weekly/monthly/cumulative charts, and ward comparison.
   - Aggregate-only Demographic Analytics supporting combined Age, Gender, Mother Tongue, Ward, and Date filters with `<5` primary suppression, complementary secondary suppression, and overlapping-query differencing protection (`429 Privacy Guard`).
6. **Events & Authenticated QR Check-In (`/ops/events` & `/ops/events/:eventId/check-in`)**: Event lifecycle management, staff assignment, camera/manual QR check-in with database-enforced uniqueness (`(event_id, membership_code, session_key)`) preventing duplicate or concurrent double check-ins, audited manual corrections, and minimal-identity attendance exports (XLSX/CSV/PDF).
7. **QR Verification Log & Export Audit History (`/ops/qr`, `/ops/exports`)**: Centralized visibility into every QR lookup and every Excel/CSV/PDF export generated.

---

## 2. Privacy & Suppression Policy
- **Card & Public QR Privacy**: `gender`, `genderSelfDescribe`, `motherTongue`, `motherTongueOther`, mobile number, and private administrative notes are strictly excluded from `PublicMembershipCardRecord` and `MembershipCardModel`.
- **Operational vs. Demographic Separation**: Operational member queries and exports (`POST /api/ops/v7/members/query`, `POST /api/ops/v7/members/export`) reject demographic fields (`gender`, `motherTongue`, `age`, `ageBand`) with HTTP `400 DEMOGRAPHIC_FILTER_RESTRICTED`.
- **Small-Group & Complementary Suppression**: Any demographic cell with count `1..4` is displayed as `<5 (Suppressed)`. If only a single cell is suppressed in a breakdown, the next-smallest non-zero cell is also suppressed (`Suppressed (Privacy Guard)`) so hidden counts cannot be inferred by subtraction from the total.
- **Overlapping-Query Differencing Guard**: Rapid narrow-delta overlapping age-range queries from the same staff account are blocked with HTTP `429 PRIVACY_DIFFERENCING_GUARD`.
- **Spreadsheet Safety**: Every CSV and Excel `.xlsx` cell is sanitized against formula injection (`=`, `+`, `-`, `@`, TAB, CR) while preserving full Marathi (Devanagari), Hindi, Gujarati, and English Unicode text.

---

## 3. Zero-Data-Loss Database Migration & Rollback Plan

### Additive Schema Migration (`db/migrations/002_bva_system_7_0.sql`)
All BVA 7.0 schema changes are 100% additive (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`). Existing records (including `BVA-1P22N`) and `bva_staff_accounts` are never modified or dropped.

#### Applying to Neon Postgres (Vercel Production)
1. Back up / create a Neon branch snapshot before applying changes.
2. Run `/db/migrations/002_bva_system_7_0.sql` in the Neon SQL Editor (or run `npx drizzle-kit push`).
3. Verify existing records:
   ```sql
   SELECT membership_code, full_name, card_version, record_version FROM bva_memberships LIMIT 10;
   SELECT COUNT(*) FROM bva_staff_accounts;
   ```

#### Safe Rollback Strategy
Because all changes are strictly additive and old columns/tables remain untouched:
- Application rollback: redeploy the previous Git commit on Vercel — older code ignores the new nullable/defaulted columns and new tables cleanly.
- Never drop `bva_memberships` or `bva_staff_accounts` during rollback.

---

## 4. Production Deployment, Scaling & Cost-Control Guide (Vercel / Cloud Run + PostgreSQL)
- **Runtime**: Node.js `22.x` LTS (`package.json` `engines.node`), explicit `.ts` ESM imports across all serverless paths, `firebase-admin@13.10.0`.
- **Connection Pooling**: Keep `POSTGRES_URL` pointed at Neon's PgBouncer pooled endpoint (or Cloud SQL Auth Proxy / PgBouncer on Cloud Run) with bounded per-instance `max` connections (`PG_POOL_MAX=10` in serverless / `20` on long-lived containers) and statement timeouts.
- **Portrait Storage at 500k+ Scale**: Migrate binary portraits from `bva_member_photos` Base64 rows to private object storage (GCS / R2 / S3) before exceeding 50,000 active members to keep PostgreSQL storage and backup sizes lean.
- **Backup & Disaster Recovery**: Enable automated daily backups + Point-in-Time Recovery (PITR) on Cloud SQL / Neon, test quarterly restore drills into a staging branch, and audit `bva_export_audit_logs` & `bva_ops_audit_logs` regularly.
