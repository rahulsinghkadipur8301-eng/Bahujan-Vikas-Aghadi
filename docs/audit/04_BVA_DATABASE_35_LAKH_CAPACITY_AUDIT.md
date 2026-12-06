# 04 — BVA Database & 35 Lakh (3,500,000) Capacity Audit

**Audit Basis:** Direct read-only SQL inspection of live original Google Cloud SQL PostgreSQL 18.6 (`cloud_sql_development_database`) via `pg_settings`, `pg_stat_user_tables`, `pg_indexes`, `information_schema.table_constraints`, `pg_column_size`, and code inspection of `src/db/schema.ts`, `src/db/index.ts`, `src/server/postgresMembershipStore.ts`, `src/server/opsMembersV7Router.ts`, and `src/server/eventPortalRouter.ts`.

---

## 1. Live Database Measured Baseline (`cloud_sql_development_database`)

- **Engine:** PostgreSQL 18.6 (`x86_64-pc-linux-gnu`)
- **Total Database Size Today:** **12.11 MB** (`12,113,599` bytes)
- **Catalog Inventory:** **35 tables**, **141 indexes**, **397 constraints**, **13 foreign keys**, **0 triggers**, **0 custom SQL functions**.
- **Measured `pg_settings` (Proves ~1 GB RAM Micro/Developer Instance):**
  - `max_connections = 50` (**CRITICAL BOTTLENECK**)
  - `shared_buffers = 128 MB` (`16384 × 8 kB`)
  - `effective_cache_size = 788 MB` (`100884 × 8 kB`)
  - `work_mem = 4 MB` (`4096 kB`)
  - `maintenance_work_mem = 64 MB`
  - `max_wal_size = 1024 MB`
  - `autovacuum = on`, `autovacuum_max_workers = 3`, `wal_level = replica`, `ssl = on`, `statement_timeout = 0` (app pool overrides to `15,000 ms`).
- **Uninspectable Cloud Infrastructure (`UNKNOWN`):** GCP machine tier string, provisioned SSD size/IOPS, region, High Availability (`REGIONAL` vs `ZONAL`), automated backup window, PITR log retention days, and Deletion Protection flag.

---

## 2. Complete Table Inventory & Measured Row Footprint

| Table Group | Tables (35 Total) | Current Live Rows | Measured Avg Row Size / Notes |
|-------------|-------------------|-------------------|-------------------------------|
| **Core Membership** | `bva_memberships` | **1** (`BVA-1P22N`) | **593 bytes** avg (`pg_column_size`); 16 KB heap, **360 KB indexes (22 indexes!)** |
| **Member Photos** | `bva_member_photos` | **1** (31.5 KB JPEG) | **42,208 bytes** avg (`data_base64` TEXT = 1.34× bloat); 114 KB table |
| **Card & Revision History** | `bva_card_issuances`, `bva_member_revisions`, `bva_ward_corrections`, `bva_member_duplicate_flags`, `bva_member_support_cases` | 1, 0, 0, 0, 0 | Append-only governance tables; **missing FKs to `bva_memberships`** |
| **Referral & Attribution** | `bva_referral_codes` (1), `bva_referral_records` (0), `bva_representatives`, `bva_named_referral_owners` | 1 code | Global code registry + single-source attribution |
| **QR & Event Attendance** | `bva_events` (0), `bva_event_attendance` (0), `bva_event_scan_events` (0), `bva_event_checkin_requests` (0), `bva_qr_verifications` (8) | 8 QR logs (88 B avg) | `bva_event_attendance` has unique `(event_id, membership_code, session_key)` |
| **Staff & Organizer Auth** | `bva_staff_accounts` (2), `bva_staff_sessions` (5), `bva_event_organizer_accounts` (1), `bva_event_organizer_sessions` (2) | 2 owners, 1 organizer | 1 owner has `mfa_enabled = false` |
| **Geo / Ward Directory** | `bva_municipal_jurisdictions` (1), `bva_towns_stations` (4), `bva_wards` (19), `bva_localities` (94), `bva_locality_aliases` (295), `bva_ward_locality_relations` (168) | Seeded VVCMC directory | Read-heavy reference data (ideal for Redis/memory caching) |
| **Ops, Analytics & Telemetry** | `bva_ops_audit_logs` (11; 187 B avg), `bva_ops_telemetry_events` (1), `bva_saved_filter_views`, `bva_analytics_snapshots`, `bva_export_jobs`, `bva_campaign_tags` | 12 rows | Audit & ops metadata |
| **Legacy / Unused Tables** | `users` (0), `audit_logs` (0), `cms_records` (0) | **0** | Dead schema tables from earlier prototype; candidate for archival/removal. |

---

## 3. Structural & Indexing Defects Found in Live Catalog

### 3.1 Duplicate Unique Indexes Across 8 Tables (Confirmed via `pg_indexes`)
Drizzle's `.unique()` column modifier combined with explicit `uniqueIndex(...)` declarations generated **redundant identical unique B-Tree indexes** on 8 tables:
1. `bva_memberships`: `membership_code` (×2), `idempotency_key` (×2) — contributing to **22 total indexes** on a single table!
2. `bva_event_organizer_accounts`: `username` (×2)
3. `bva_event_organizer_sessions`: `token_hash` (×2)
4. `bva_named_referral_owners`: `active_referral_code` (×2)
5. `bva_referral_records`: `new_membership_code` (×2)
6. `bva_representatives`: `referral_code` (×2)
7. `bva_staff_accounts`: `email` (×2)
8. `bva_staff_sessions`: `token_hash` (×2)

**Impact at 35 Lakh Rows:** Every single member `INSERT` or `UPDATE` must update **22 B-Tree indexes** on `bva_memberships` plus indexes on 4 other tables — causing massive WAL amplification, slower registrations, frequent autovacuum bloat, and **~10–15 GB of unnecessary index RAM/disk usage**.

### 3.2 Missing Foreign Key Constraints (Referential Integrity Gaps)
Only 13 foreign keys exist across 35 tables. Missing FKs include:
- `bva_memberships.residential_ward_id` -> `bva_wards.ward_id`
- `bva_event_attendance.membership_code` -> `bva_memberships.membership_code`
- `bva_member_revisions.membership_code` -> `bva_memberships.membership_code`
- `bva_card_issuances.membership_code` -> `bva_memberships.membership_code`
- `bva_qr_verifications.membership_code` -> `bva_memberships.membership_code`
- `bva_referral_records.new_membership_code` -> `bva_memberships.membership_code`

---

## 4. Storage Growth Projections: 10,000 to 50,00,000 (50 Lakh) Members

Assumptions based on **measured live row sizes** (`bva_memberships`: ~600 B heap + ~1.4× tuple/MVCC/fillfactor overhead ≈ 850 B/row; lean ~8 indexes ≈ 1.0 KB/row vs current 22 indexes ≈ 3.0 KB/row; supporting tables `bva_referral_codes` + `bva_card_issuances` + `bva_referral_records` ≈ 600 B/member; QR/audit/event logs modeled separately):

### A. PostgreSQL Relational Data Size (EXCLUDING Photos — Recommended GCS Architecture)

| Member Count | Lower Bound (Lean 8 Indexes) | Expected (Relational + Logs + Indexes) | Upper Bound (Current 22 Indexes + High Activity Logs) | Recommended Cloud SQL Disk |
|--------------|------------------------------|----------------------------------------|-------------------------------------------------------|----------------------------|
| **10,000** | 25 MB | 50 MB | 120 MB | 20 GB SSD |
| **1,00,000 (1L)** | 250 MB | 500 MB | 1.2 GB | 25 GB SSD |
| **5,00,000 (5L)** | 1.3 GB | 2.5 GB | 6.0 GB | 50 GB SSD |
| **10,00,000 (10L)** | 2.5 GB | 5.5 GB | 12.5 GB | 100 GB SSD |
| **35,00,000 (35L)** | **8.8 GB** | **19 GB** | **45 GB** | **150–250 GB SSD (autogrow)** |
| **50,00,000 (50L)** | 12.5 GB | 28 GB | 65 GB | 250–350 GB SSD (autogrow) |

### B. Photograph Storage Comparison: Current Base64 in PostgreSQL vs. Private GCS

| Member Count | Current Avg (31.5 KB JPEG) -> **GCS** | Current Avg (31.5 KB) -> **PG Base64 (+34% + TOAST)** | Realistic Avg (150 KB JPEG) -> **GCS** | Realistic Avg (150 KB) -> **PG Base64** | Max Ceiling (450 KB) -> **PG Base64** |
|--------------|----------------------------------------|-------------------------------------------------------|----------------------------------------|-----------------------------------------|---------------------------------------|
| **10,000** | 0.31 GB | 0.44 GB | 1.5 GB | 2.1 GB | 6.2 GB |
| **1,00,000 (1L)** | 3.15 GB | 4.4 GB | 15 GB | 21 GB | 62 GB |
| **10,00,000 (10L)** | 31.5 GB | 44 GB | 150 GB | 210 GB | 620 GB |
| **35,00,000 (35L)** | **110 GB** | **154 GB** | **525 GB** | **735 GB** | **2,170 GB (2.17 TB)** |
| **50,00,000 (50L)** | 158 GB | 220 GB | 750 GB | 1,050 GB | 3,100 GB (3.1 TB) |

**Verdict on Photo Storage:** Keeping photos as Base64 inside PostgreSQL is **architecturally unviable above 50,000–1,00,000 members**. At 35 lakh members, 735 GB–2.17 TB inside Cloud SQL SSD + automated daily backups + HA standby doubles storage costs (2× HA + 7–30 backups) and extends PITR restore times from ~20 minutes to **3–8+ hours**. Moving photos to **private Google Cloud Storage (Standard, `asia-south1`, ~$0.02/GB/mo)** cuts photo storage cost by **~85–90%** and keeps PostgreSQL lean (< 25 GB) so indexes stay hot in RAM!

---

## 5. Query Bottleneck Analysis at 35 Lakh Rows

| Query / Endpoint | Current Implementation | Behavior at 35 Lakh Rows | Required Optimization |
|------------------|------------------------|--------------------------|-----------------------|
| **Admin Member Search** (`opsMembersV7Router.ts:149-158`) | `ILIKE '%search%'` across name, locality, code, last4 + `OFFSET (page-1)*pageSize` | **DISASTER:** Full sequential scan of 35L rows (5–30+ sec timeout); deep `OFFSET` scans and discards hundreds of thousands of rows. | Add `pg_trgm` GIN index on `full_name`/`locality` (or exact prefix/code lookup) + **keyset/cursor pagination** (`WHERE (issued_at, membership_code) < ($1, $2)`). |
| **Event QR Check-In** (`eventPortalRouter.ts:1032-1045`) | `SELECT COUNT(DISTINCT membership_code) FROM bva_event_attendance WHERE event_id=$1` on **every single scan** | **BOTTLENECK:** At 50,000 rally attendees & 200 phones scanning, 200 concurrent `COUNT(DISTINCT)` queries hammer CPU/locks. | Maintain an atomic counter (`bva_events.unique_attendance_count` incremented only when `INSERT ... ON CONFLICT` returns a row) or Redis `INCR`. |
| **Public QR Verify** (`membershipApiRouter.ts:486`) | `SELECT` member + `SELECT` Base64 photo + synchronous `INSERT INTO bva_qr_verifications` | Write amplification on read path; unbounded table growth (`bva_qr_verifications` grows to tens of millions of rows). | Cache immutable member verification payload in Redis (short TTL, invalidate on edit/revoke); batch/async verification logging; **monthly range partitioning** on `bva_qr_verifications` and `bva_event_scan_events`. |
| **Pool Saturation** (`src/db/index.ts:111-112`) | `PG_POOL_MAX = 20` vs `max_connections = 50` | 3 Cloud Run instances (`60 > 50`) crash PostgreSQL connections with `FATAL: sorry, too many clients already`. | Deploy **PgBouncer** (transaction pooling) or Cloud SQL Enterprise Plus Managed Connection Pooling; lower app `PG_POOL_MAX` to `5–10`. |

---

## 6. Recommended PostgreSQL Engineering Plan for 35 Lakh Scale

1. **Zero-Downtime GCS Photo Migration:** Add `storage_provider` (`'pg_base64' | 'gcs'`) & `gcs_object_path` columns; write all new photos directly to private GCS; run a throttled background worker to migrate existing rows; purge `data_base64` only after SHA-256 verification.
2. **Index Rationalization:** Drop the 10+ duplicate unique indexes and prune low-selectivity single-column indexes on `bva_memberships` from **22 down to ~8–10 purpose-built composite/partial indexes**.
3. **Partition High-Churn Append-Only Logs:** Range-partition `bva_qr_verifications`, `bva_event_scan_events`, and `bva_ops_audit_logs` by month (`created_at`) so old logs can be archived/dropped without `VACUUM` storms.
4. **Autovacuum & Connection Tuning:** Tune per-table `autovacuum_vacuum_scale_factor = 0.02` on `bva_memberships` and `bva_event_attendance`; enforce `lock_timeout = '5s'`, `idle_in_transaction_session_timeout = '15s'`, and enable `pg_stat_statements`.
