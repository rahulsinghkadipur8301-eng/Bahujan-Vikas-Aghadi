import { sql } from 'drizzle-orm';
import { db, isPostgresConfigured } from './index.ts';

let schemaEnsured = false;
let mobileEncryptedColumnAvailable = true;
let lastSchemaAttemptAt = 0;
let schemaEnsureInFlight: Promise<boolean> | null = null;

const RETRY_COOLDOWN_MS = 60_000;

const REQUIRED_TABLES = [
  'bva_member_photos',
  'bva_memberships',
  'bva_wards',
  'bva_referral_codes',
  'bva_card_issuances',
  'bva_qr_verifications',
  'bva_staff_accounts',
  'bva_events',
  'bva_event_organizer_accounts'
] as const;

const REQUIRED_MEMBERSHIP_COLUMNS = [
  'mobile_number_encrypted',
  'station_town',
  'pin_code',
  'residential_ward_id',
  'residential_ward_number',
  'qr_status',
  'card_version',
  'card_status',
  'blood_group',
  'gender',
  'mother_tongue'
] as const;

/**
 * Complete, strictly additive, idempotent DDL statements ensuring ANY separate
 * PostgreSQL / Neon database (empty, v4, v5, v6, or v7) automatically has every
 * table, column (including `mobile_number_encrypted` and BVA 7.0 columns), and
 * lookup index required by the entire BVA website, Membership API, Operations
 * Centre, and Event Attendance Portal.
 *
 * NEVER drops tables/columns or mutates existing records destructively.
 */
export const POSTGRES_SCHEMA_COMPAT_STATEMENTS: readonly string[] = [
  // Core platform tables
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    uid TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_uid TEXT,
    actor_email TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_slug TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS cms_records (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL,
    module_type TEXT NOT NULL,
    title_en TEXT NOT NULL,
    title_mr TEXT NOT NULL,
    title_hi TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    summary_mr TEXT NOT NULL,
    summary_hi TEXT NOT NULL,
    body_en TEXT NOT NULL,
    body_mr TEXT NOT NULL,
    body_hi TEXT NOT NULL,
    event_date TEXT NOT NULL,
    decade TEXT NOT NULL,
    region TEXT NOT NULL,
    category TEXT NOT NULL,
    attribution_type TEXT NOT NULL,
    responsible_org TEXT NOT NULL,
    verification_state TEXT NOT NULL,
    workflow_status TEXT NOT NULL,
    translation_status TEXT NOT NULL,
    source_title TEXT NOT NULL,
    source_url TEXT NOT NULL,
    source_publisher TEXT NOT NULL,
    media_path TEXT NOT NULL,
    media_creator TEXT NOT NULL,
    media_attribution TEXT NOT NULL,
    media_permission TEXT NOT NULL,
    is_sample_staging BOOLEAN NOT NULL,
    created_by_uid TEXT,
    approved_by_uid TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    published_at TIMESTAMP
  )`,

  // BVA Membership & Location tables
  `CREATE TABLE IF NOT EXISTS bva_member_photos (
    object_key TEXT PRIMARY KEY,
    mime_type TEXT NOT NULL,
    byte_size INTEGER NOT NULL,
    sha256 TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_wards (
    ward_id TEXT PRIMARY KEY,
    jurisdiction TEXT NOT NULL DEFAULT 'VVCMC',
    ward_number INTEGER NOT NULL,
    ward_name_en TEXT NOT NULL,
    ward_name_mr TEXT NOT NULL,
    ward_name_hi TEXT NOT NULL,
    assembly_constituency TEXT NOT NULL DEFAULT '',
    boundary_version TEXT NOT NULL DEFAULT 'VVCMC-2026-v1',
    effective_date TEXT NOT NULL DEFAULT '2026-01-17',
    source_document TEXT NOT NULL DEFAULT 'VVCMC Official Ward Delimitation & Jan 2026 Gazette',
    verification_status TEXT NOT NULL DEFAULT 'verified',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_wards_jurisdiction_num ON bva_wards (jurisdiction, ward_number)`,

  `CREATE TABLE IF NOT EXISTS bva_municipal_jurisdictions (
    jurisdiction_id TEXT PRIMARY KEY,
    name_en TEXT NOT NULL,
    name_mr TEXT NOT NULL,
    name_hi TEXT NOT NULL,
    district TEXT NOT NULL DEFAULT 'Palghar',
    state TEXT NOT NULL DEFAULT 'Maharashtra',
    active_boundary_version TEXT NOT NULL DEFAULT 'VVCMC-2026-v1',
    source_document TEXT NOT NULL DEFAULT 'VVCMC Official Ward Delimitation & Jan 2026 Gazette',
    verification_status TEXT NOT NULL DEFAULT 'verified',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_towns_stations (
    town_id TEXT PRIMARY KEY,
    jurisdiction_id TEXT NOT NULL REFERENCES bva_municipal_jurisdictions(jurisdiction_id) ON DELETE RESTRICT,
    name_en TEXT NOT NULL,
    name_mr TEXT NOT NULL,
    name_hi TEXT NOT NULL,
    card_display_label TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_localities (
    locality_id TEXT PRIMARY KEY,
    jurisdiction_id TEXT NOT NULL REFERENCES bva_municipal_jurisdictions(jurisdiction_id) ON DELETE RESTRICT,
    town_id TEXT NOT NULL REFERENCES bva_towns_stations(town_id) ON DELETE RESTRICT,
    name_en TEXT NOT NULL,
    name_mr TEXT NOT NULL,
    name_hi TEXT NOT NULL,
    pin_codes_csv TEXT NOT NULL DEFAULT '',
    verification_status TEXT NOT NULL DEFAULT 'verified',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_locality_aliases (
    id SERIAL PRIMARY KEY,
    locality_id TEXT NOT NULL REFERENCES bva_localities(locality_id) ON DELETE CASCADE,
    alias_text TEXT NOT NULL,
    normalized_alias TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_loc_alias_unique ON bva_locality_aliases (locality_id, normalized_alias)`,
  `CREATE TABLE IF NOT EXISTS bva_ward_locality_relations (
    id SERIAL PRIMARY KEY,
    ward_id TEXT NOT NULL REFERENCES bva_wards(ward_id) ON DELETE CASCADE,
    locality_id TEXT NOT NULL REFERENCES bva_localities(locality_id) ON DELETE CASCADE,
    boundary_version TEXT NOT NULL DEFAULT 'VVCMC-2026-v1',
    match_type TEXT NOT NULL DEFAULT 'primary',
    note_en TEXT NOT NULL DEFAULT 'Your selected locality appears within this ward''s mapped area.'
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_ward_loc_pair ON bva_ward_locality_relations (ward_id, locality_id, boundary_version)`,

  `CREATE TABLE IF NOT EXISTS bva_representatives (
    rep_id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    role_type TEXT NOT NULL DEFAULT 'ELECTED_NAGARSEVAK',
    office_title TEXT NOT NULL,
    jurisdiction TEXT NOT NULL DEFAULT 'VVCMC',
    assigned_ward_id TEXT NOT NULL,
    assigned_ward_number INTEGER NOT NULL,
    term_start TEXT NOT NULL,
    term_end TEXT,
    referral_code TEXT NOT NULL UNIQUE,
    referral_code_status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_named_referral_owners (
    named_owner_id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    role_category TEXT NOT NULL,
    jurisdiction_id TEXT,
    assigned_ward_id TEXT,
    assigned_ward_number INTEGER,
    active_referral_code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active',
    valid_from TEXT NOT NULL,
    expires_at TEXT,
    internal_notes TEXT NOT NULL DEFAULT '',
    authorized_by_staff_email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_referral_codes (
    code TEXT PRIMARY KEY,
    code_format TEXT NOT NULL,
    owner_type TEXT NOT NULL,
    owner_ref_id TEXT NOT NULL,
    owner_display_name TEXT NOT NULL DEFAULT '',
    jurisdiction_id TEXT,
    assigned_ward_id TEXT,
    assigned_ward_number INTEGER,
    status TEXT NOT NULL DEFAULT 'active',
    valid_from TEXT NOT NULL,
    expires_at TEXT,
    replaced_by_code TEXT,
    created_by_staff_email TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS bva_memberships (
    id BIGSERIAL PRIMARY KEY,
    membership_code TEXT NOT NULL UNIQUE,
    idempotency_key TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    mobile_number_hash TEXT NOT NULL,
    mobile_last4 TEXT NOT NULL,
    mobile_number_encrypted TEXT,
    date_of_birth TEXT NOT NULL,
    blood_group TEXT,
    station_town TEXT NOT NULL DEFAULT '',
    locality_id TEXT,
    locality TEXT NOT NULL,
    pin_code TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL,
    card_language TEXT NOT NULL DEFAULT 'mr',
    photo_object_key TEXT NOT NULL REFERENCES bva_member_photos(object_key) ON DELETE RESTRICT,
    record_status TEXT NOT NULL DEFAULT 'active',
    consent_voluntary BOOLEAN NOT NULL DEFAULT TRUE,
    consent_public_card BOOLEAN NOT NULL DEFAULT TRUE,
    owner_firebase_uid TEXT,
    created_ip_hash TEXT,
    residential_ward_id TEXT,
    residential_ward_number INTEGER,
    ward_jurisdiction TEXT NOT NULL DEFAULT 'VVCMC',
    ward_boundary_version TEXT NOT NULL DEFAULT 'VVCMC-2026-v1',
    ward_verification_status TEXT NOT NULL DEFAULT 'unconfirmed',
    primary_enrollment_source TEXT NOT NULL DEFAULT 'DIRECT',
    referrer_member_code TEXT,
    referrer_representative_id TEXT,
    referrer_representative_ward INTEGER,
    referrer_named_owner_id TEXT,
    referral_code_used TEXT,
    qr_token_version INTEGER NOT NULL DEFAULT 1,
    qr_status TEXT NOT NULL DEFAULT 'active',
    gender TEXT,
    gender_self_describe TEXT,
    mother_tongue TEXT,
    mother_tongue_other TEXT,
    card_version INTEGER NOT NULL DEFAULT 1,
    card_status TEXT NOT NULL DEFAULT 'issued',
    card_generated_at TIMESTAMPTZ,
    record_version INTEGER NOT NULL DEFAULT 1,
    correction_status TEXT NOT NULL DEFAULT 'none',
    last_edited_by_staff_email TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  // Additive column upgrades for older pre-v7 bva_memberships tables (single atomic ALTER)
  `ALTER TABLE bva_memberships
    ADD COLUMN IF NOT EXISTS mobile_number_encrypted TEXT,
    ADD COLUMN IF NOT EXISTS station_town TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS locality_id TEXT,
    ADD COLUMN IF NOT EXISTS pin_code TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS owner_firebase_uid TEXT,
    ADD COLUMN IF NOT EXISTS created_ip_hash TEXT,
    ADD COLUMN IF NOT EXISTS residential_ward_id TEXT,
    ADD COLUMN IF NOT EXISTS residential_ward_number INTEGER,
    ADD COLUMN IF NOT EXISTS ward_jurisdiction TEXT NOT NULL DEFAULT 'VVCMC',
    ADD COLUMN IF NOT EXISTS ward_boundary_version TEXT NOT NULL DEFAULT 'VVCMC-2026-v1',
    ADD COLUMN IF NOT EXISTS ward_verification_status TEXT NOT NULL DEFAULT 'unconfirmed',
    ADD COLUMN IF NOT EXISTS primary_enrollment_source TEXT NOT NULL DEFAULT 'DIRECT',
    ADD COLUMN IF NOT EXISTS referrer_member_code TEXT,
    ADD COLUMN IF NOT EXISTS referrer_representative_id TEXT,
    ADD COLUMN IF NOT EXISTS referrer_representative_ward INTEGER,
    ADD COLUMN IF NOT EXISTS referrer_named_owner_id TEXT,
    ADD COLUMN IF NOT EXISTS referral_code_used TEXT,
    ADD COLUMN IF NOT EXISTS qr_token_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS qr_status TEXT NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS blood_group TEXT,
    ADD COLUMN IF NOT EXISTS gender TEXT,
    ADD COLUMN IF NOT EXISTS gender_self_describe TEXT,
    ADD COLUMN IF NOT EXISTS mother_tongue TEXT,
    ADD COLUMN IF NOT EXISTS mother_tongue_other TEXT,
    ADD COLUMN IF NOT EXISTS card_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS card_status TEXT NOT NULL DEFAULT 'issued',
    ADD COLUMN IF NOT EXISTS card_generated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS record_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS correction_status TEXT NOT NULL DEFAULT 'none',
    ADD COLUMN IF NOT EXISTS last_edited_by_staff_email TEXT`,
  `CREATE INDEX IF NOT EXISTS idx_bva_memberships_blood_group ON bva_memberships (blood_group)`,

  // Migrate any values if legacy typo column `mobile_encrypted` exists on an existing database
  `DO $$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'bva_memberships' AND column_name = 'mobile_encrypted'
    ) THEN
      UPDATE bva_memberships
      SET mobile_number_encrypted = mobile_encrypted
      WHERE mobile_number_encrypted IS NULL AND mobile_encrypted IS NOT NULL;
    END IF;
  END $$`,

  `CREATE INDEX IF NOT EXISTS idx_bva_memberships_mobile_last4_status ON bva_memberships (mobile_last4, record_status, issued_at)`,

  // Operational & audit tables
  `CREATE TABLE IF NOT EXISTS bva_ward_corrections (
    id BIGSERIAL PRIMARY KEY,
    membership_code TEXT NOT NULL,
    previous_ward_id TEXT,
    previous_ward_number INTEGER,
    new_ward_id TEXT NOT NULL,
    new_ward_number INTEGER NOT NULL,
    boundary_version TEXT NOT NULL,
    reason TEXT NOT NULL,
    staff_email TEXT NOT NULL,
    staff_role TEXT NOT NULL,
    corrected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_referral_records (
    id BIGSERIAL PRIMARY KEY,
    new_membership_code TEXT NOT NULL UNIQUE,
    referral_type TEXT NOT NULL,
    referral_code_used TEXT NOT NULL,
    referring_member_code TEXT,
    referring_rep_id TEXT,
    referring_rep_ward_number INTEGER,
    referring_named_owner_id TEXT,
    applicant_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
    attribution_status TEXT NOT NULL DEFAULT 'active',
    correction_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_duplicate_cases (
    id BIGSERIAL PRIMARY KEY,
    case_number TEXT NOT NULL UNIQUE,
    flag_type TEXT NOT NULL,
    primary_membership_code TEXT NOT NULL,
    related_membership_code TEXT,
    summary TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    decision_note TEXT,
    resolved_by_staff_email TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS bva_support_cases (
    id BIGSERIAL PRIMARY KEY,
    case_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    membership_code_ref TEXT,
    assigned_staff_email TEXT,
    summary TEXT NOT NULL,
    resolution_notes TEXT,
    created_by_staff_email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_staff_accounts (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    mfa_secret_enc TEXT NOT NULL,
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'active',
    failed_login_count INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_staff_sessions (
    session_id TEXT PRIMARY KEY,
    staff_account_id INTEGER NOT NULL REFERENCES bva_staff_accounts(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    mfa_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ip_hash TEXT,
    user_agent TEXT NOT NULL DEFAULT '',
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_ops_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    staff_email TEXT NOT NULL,
    staff_role TEXT NOT NULL,
    action_type TEXT NOT NULL,
    target_ref TEXT NOT NULL,
    outcome TEXT NOT NULL,
    reason_or_case TEXT NOT NULL DEFAULT '',
    metadata_json TEXT NOT NULL DEFAULT '{}',
    ip_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_ops_telemetry_events (
    id BIGSERIAL PRIMARY KEY,
    endpoint TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    error_code TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  // BVA 7.0 additive tables
  `CREATE TABLE IF NOT EXISTS bva_member_revisions (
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
  )`,
  `CREATE TABLE IF NOT EXISTS bva_card_issuances (
    id BIGSERIAL PRIMARY KEY,
    membership_code TEXT NOT NULL,
    card_version INTEGER NOT NULL DEFAULT 1,
    action_type TEXT NOT NULL,
    qr_token_version INTEGER NOT NULL DEFAULT 1,
    reason TEXT NOT NULL DEFAULT '',
    actor_type TEXT NOT NULL DEFAULT 'system',
    actor_email TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_qr_verifications (
    id BIGSERIAL PRIMARY KEY,
    membership_code TEXT NOT NULL,
    verification_result TEXT NOT NULL,
    verification_source TEXT NOT NULL,
    staff_email TEXT,
    event_id TEXT,
    request_id TEXT NOT NULL DEFAULT '',
    verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_events (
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
  )`,
  `CREATE TABLE IF NOT EXISTS bva_event_staff_assignments (
    id BIGSERIAL PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
    staff_email TEXT NOT NULL,
    role_in_event TEXT NOT NULL DEFAULT 'scanner',
    assigned_by_staff_email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_staff_unique ON bva_event_staff_assignments (event_id, staff_email)`,
  `CREATE TABLE IF NOT EXISTS bva_event_attendance (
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
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_att_unique ON bva_event_attendance (event_id, membership_code, session_key)`,
  `CREATE TABLE IF NOT EXISTS bva_event_scan_events (
    id BIGSERIAL PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
    membership_code_ref TEXT NOT NULL,
    scan_outcome TEXT NOT NULL,
    staff_email TEXT NOT NULL,
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_attendance_corrections (
    id BIGSERIAL PRIMARY KEY,
    attendance_id INTEGER NOT NULL,
    event_id TEXT NOT NULL,
    membership_code TEXT NOT NULL,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    reason TEXT NOT NULL,
    staff_email TEXT NOT NULL,
    corrected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_export_audit_logs (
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
  )`,
  `CREATE TABLE IF NOT EXISTS bva_saved_filter_views (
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
  )`,

  // Event Attendance Portal dedicated tables
  `CREATE TABLE IF NOT EXISTS bva_event_organizer_accounts (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL DEFAULT 'BVA Event Organizer',
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    credential_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'active',
    last_login_at TIMESTAMPTZ,
    rotated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_event_organizer_sessions (
    session_id TEXT PRIMARY KEY,
    account_id INTEGER REFERENCES bva_event_organizer_accounts(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT 'BVA Event Organizer',
    token_hash TEXT NOT NULL UNIQUE,
    credential_version INTEGER NOT NULL DEFAULT 1,
    ip_hash TEXT,
    user_agent TEXT NOT NULL DEFAULT '',
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bva_event_checkin_requests (
    request_id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
    membership_code_ref TEXT NOT NULL,
    outcome TEXT NOT NULL,
    response_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
];

async function inspectExistingSchema(): Promise<{
  allPresent: boolean;
  hasMobileNumberEncrypted: boolean;
}> {
  const result = await db.execute(sql`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN (
        'bva_member_photos',
        'bva_memberships',
        'bva_wards',
        'bva_referral_codes',
        'bva_card_issuances',
        'bva_qr_verifications',
        'bva_staff_accounts',
        'bva_events',
        'bva_event_organizer_accounts'
      )
  `);

  const rows = (result as { rows?: Array<{ table_name?: string; column_name?: string }> }).rows || [];
  const presentTables = new Set<string>();
  const membershipColumns = new Set<string>();

  for (const row of rows) {
    if (row.table_name) {
      presentTables.add(row.table_name);
      if (row.table_name === 'bva_memberships' && row.column_name) {
        membershipColumns.add(row.column_name);
      }
    }
  }

  const allTablesPresent = REQUIRED_TABLES.every((t) => presentTables.has(t));
  const allColsPresent = REQUIRED_MEMBERSHIP_COLUMNS.every((c) => membershipColumns.has(c));

  return {
    allPresent: allTablesPresent && allColsPresent,
    hasMobileNumberEncrypted: membershipColumns.has('mobile_number_encrypted')
  };
}

export function getSchemaCompatStatus(): { ready: boolean } {
  return { ready: schemaEnsured };
}

export function hasMobileNumberEncryptedColumn(): boolean {
  return mobileEncryptedColumnAvailable;
}

/**
 * Ensures all required PostgreSQL tables and additive compatibility columns
 * (including `mobile_number_encrypted` on `bva_memberships`) exist once per cold start.
 *
 * Uses a fast read-only `information_schema.columns` check first so least-privilege
 * runtime roles (such as Cloud SQL app users where DDL is managed externally) succeed
 * immediately with zero DDL permission errors.
 */
export async function ensurePostgresSchemaReady(): Promise<boolean> {
  if (schemaEnsured) return true;
  if (!isPostgresConfigured()) return false;
  if (schemaEnsureInFlight) {
    return schemaEnsureInFlight;
  }
  if (lastSchemaAttemptAt > 0 && Date.now() - lastSchemaAttemptAt < RETRY_COOLDOWN_MS) {
    return schemaEnsured;
  }

  schemaEnsureInFlight = (async () => {
    lastSchemaAttemptAt = Date.now();
    try {
      const before = await inspectExistingSchema();
      mobileEncryptedColumnAvailable = before.hasMobileNumberEncrypted;
      if (before.allPresent) {
        schemaEnsured = true;
        return true;
      }

      // Some tables or columns are missing — run each additive DDL statement independently
      // so one restricted statement never blocks critical `bva_memberships` column additions.
      for (const statement of POSTGRES_SCHEMA_COMPAT_STATEMENTS) {
        try {
          await db.execute(sql.raw(statement));
        } catch {
          // Continue through remaining independent additive statements
        }
      }

      const after = await inspectExistingSchema();
      mobileEncryptedColumnAvailable = after.hasMobileNumberEncrypted;
      schemaEnsured = after.allPresent;
      return schemaEnsured;
    } catch (err) {
      console.error(
        '[db-schema] ensurePostgresSchemaReady warning:',
        err instanceof Error ? err.message : 'unknown'
      );
      return false;
    } finally {
      schemaEnsureInFlight = null;
    }
  })();

  return schemaEnsureInFlight;
}
