-- BVA Membership Management System 7.0
-- Strictly additive, idempotent, zero-data-loss PostgreSQL migration.
-- Safe for both Google Cloud SQL PostgreSQL and Neon PostgreSQL (Vercel).
-- Preserves all existing memberships, permanent BVA-XXXXX IDs, photos, referrals, and staff accounts.

BEGIN;

-- 1. Additive columns on bva_memberships
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS gender_self_describe TEXT;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS mother_tongue TEXT;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS mother_tongue_other TEXT;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS card_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS card_status TEXT NOT NULL DEFAULT 'issued';
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS card_generated_at TIMESTAMPTZ;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS record_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS correction_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE bva_memberships ADD COLUMN IF NOT EXISTS last_edited_by_staff_email TEXT;

-- Backfill card_generated_at safely for existing records without altering issued_at or membership_code
UPDATE bva_memberships
SET card_generated_at = issued_at
WHERE card_generated_at IS NULL;

-- Operational & analytics indexes on bva_memberships
CREATE INDEX IF NOT EXISTS idx_bva_memberships_ward_id_issued ON bva_memberships (residential_ward_id, issued_at);
CREATE INDEX IF NOT EXISTS idx_bva_memberships_gender ON bva_memberships (gender);
CREATE INDEX IF NOT EXISTS idx_bva_memberships_mother_tongue ON bva_memberships (mother_tongue);
CREATE INDEX IF NOT EXISTS idx_bva_memberships_card_status ON bva_memberships (card_status);
CREATE INDEX IF NOT EXISTS idx_bva_memberships_correction_status ON bva_memberships (correction_status);

-- 2. Immutable Member Revision History
CREATE TABLE IF NOT EXISTS bva_member_revisions (
  id BIGSERIAL PRIMARY KEY,
  membership_code TEXT NOT NULL,
  changed_fields_json TEXT NOT NULL DEFAULT '[]',
  previous_json TEXT NOT NULL DEFAULT '{}',
  updated_json TEXT NOT NULL DEFAULT '{}',
  reason TEXT NOT NULL,
  staff_email TEXT NOT NULL,
  staff_role TEXT NOT NULL,
  record_version_before INTEGER NOT NULL DEFAULT 1,
  record_version_after INTEGER NOT NULL DEFAULT 2,
  approval_status TEXT NOT NULL DEFAULT 'applied',
  approved_by_staff_email TEXT,
  request_id TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_rev_member_created ON bva_member_revisions (membership_code, created_at);
CREATE INDEX IF NOT EXISTS idx_bva_rev_staff ON bva_member_revisions (staff_email);
CREATE INDEX IF NOT EXISTS idx_bva_rev_approval ON bva_member_revisions (approval_status);

-- 3. Membership Card Issuance & Regeneration History
CREATE TABLE IF NOT EXISTS bva_card_issuances (
  id BIGSERIAL PRIMARY KEY,
  membership_code TEXT NOT NULL,
  card_version INTEGER NOT NULL DEFAULT 1,
  action_type TEXT NOT NULL,
  qr_token_version INTEGER NOT NULL DEFAULT 1,
  reason TEXT NOT NULL DEFAULT '',
  actor_type TEXT NOT NULL DEFAULT 'system',
  actor_email TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_card_iss_member_at ON bva_card_issuances (membership_code, issued_at);
CREATE INDEX IF NOT EXISTS idx_bva_card_iss_action ON bva_card_issuances (action_type);

-- 4. Retained QR Verification & Inspection Events (no continuous geolocation)
CREATE TABLE IF NOT EXISTS bva_qr_verifications (
  id BIGSERIAL PRIMARY KEY,
  membership_code TEXT NOT NULL,
  verification_result TEXT NOT NULL,
  verification_source TEXT NOT NULL,
  staff_email TEXT,
  event_id TEXT,
  request_id TEXT NOT NULL DEFAULT '',
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_qr_ver_member_at ON bva_qr_verifications (membership_code, verified_at);
CREATE INDEX IF NOT EXISTS idx_bva_qr_ver_source_at ON bva_qr_verifications (verification_source, verified_at);
CREATE INDEX IF NOT EXISTS idx_bva_qr_ver_event_at ON bva_qr_verifications (event_id, verified_at);

-- 5. Event Management
CREATE TABLE IF NOT EXISTS bva_events (
  event_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  checkin_open_at TIMESTAMPTZ,
  checkin_close_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft',
  organizer_name TEXT NOT NULL DEFAULT '',
  ward_id TEXT,
  ward_number INTEGER,
  capacity INTEGER,
  allow_multi_session BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_staff_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_events_status_start ON bva_events (status, start_at);
CREATE INDEX IF NOT EXISTS idx_bva_events_ward ON bva_events (ward_id);

-- 6. Event Staff Assignments
CREATE TABLE IF NOT EXISTS bva_event_staff_assignments (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
  staff_email TEXT NOT NULL,
  role_in_event TEXT NOT NULL DEFAULT 'scanner',
  assigned_by_staff_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_staff_unique ON bva_event_staff_assignments (event_id, staff_email);
CREATE INDEX IF NOT EXISTS idx_bva_event_staff_email ON bva_event_staff_assignments (staff_email);

-- 7. Event Attendance (Database uniqueness constraint prevents duplicate/concurrent check-ins)
CREATE TABLE IF NOT EXISTS bva_event_attendance (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
  membership_code TEXT NOT NULL,
  session_key TEXT NOT NULL DEFAULT 'main',
  checkin_method TEXT NOT NULL DEFAULT 'qr_scan',
  attendance_status TEXT NOT NULL DEFAULT 'checked_in',
  staff_email TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_att_unique ON bva_event_attendance (event_id, membership_code, session_key);
CREATE INDEX IF NOT EXISTS idx_bva_event_att_event_at ON bva_event_attendance (event_id, checked_in_at);
CREATE INDEX IF NOT EXISTS idx_bva_event_att_member ON bva_event_attendance (membership_code);

-- 8. Event Scan Telemetry (for duplicate & failed scan metrics)
CREATE TABLE IF NOT EXISTS bva_event_scan_events (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
  membership_code_ref TEXT NOT NULL,
  scan_outcome TEXT NOT NULL,
  staff_email TEXT NOT NULL,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_event_scans_event_at ON bva_event_scan_events (event_id, scanned_at);
CREATE INDEX IF NOT EXISTS idx_bva_event_scans_outcome ON bva_event_scan_events (event_id, scan_outcome);

-- 9. Attendance Corrections Audit
CREATE TABLE IF NOT EXISTS bva_attendance_corrections (
  id BIGSERIAL PRIMARY KEY,
  attendance_id INTEGER NOT NULL,
  event_id TEXT NOT NULL,
  membership_code TEXT NOT NULL,
  previous_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  reason TEXT NOT NULL,
  staff_email TEXT NOT NULL,
  corrected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_att_corr_event ON bva_attendance_corrections (event_id, corrected_at);
CREATE INDEX IF NOT EXISTS idx_bva_att_corr_member ON bva_attendance_corrections (membership_code);

-- 10. Export Audit Logs
CREATE TABLE IF NOT EXISTS bva_export_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  export_id TEXT NOT NULL UNIQUE,
  export_category TEXT NOT NULL,
  format TEXT NOT NULL,
  report_title TEXT NOT NULL,
  filter_summary_json TEXT NOT NULL DEFAULT '{}',
  selected_columns_json TEXT NOT NULL DEFAULT '[]',
  record_count INTEGER NOT NULL DEFAULT 0,
  purpose TEXT NOT NULL DEFAULT '',
  staff_email TEXT NOT NULL,
  staff_role TEXT NOT NULL,
  request_id TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_exports_created ON bva_export_audit_logs (created_at);
CREATE INDEX IF NOT EXISTS idx_bva_exports_staff ON bva_export_audit_logs (staff_email);
CREATE INDEX IF NOT EXISTS idx_bva_exports_category ON bva_export_audit_logs (export_category);

-- 11. Saved Filter Views
CREATE TABLE IF NOT EXISTS bva_saved_filter_views (
  id BIGSERIAL PRIMARY KEY,
  view_id TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL,
  name TEXT NOT NULL,
  filter_tree_json TEXT NOT NULL,
  columns_json TEXT NOT NULL DEFAULT '[]',
  sort_json TEXT NOT NULL DEFAULT '{}',
  created_by_staff_email TEXT NOT NULL,
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bva_filter_views_scope ON bva_saved_filter_views (scope);
CREATE INDEX IF NOT EXISTS idx_bva_filter_views_owner ON bva_saved_filter_views (created_by_staff_email);

COMMIT;
