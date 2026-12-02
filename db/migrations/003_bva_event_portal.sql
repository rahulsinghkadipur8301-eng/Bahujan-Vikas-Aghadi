-- ============================================================================
-- BVA Event Attendance Portal — Additive PostgreSQL Migration (Neon & Cloud SQL)
-- Safe & idempotent: adds organizer auth, server sessions & check-in idempotency.
-- Does NOT alter or delete any existing memberships, events, or staff records.
-- ============================================================================

CREATE TABLE IF NOT EXISTS bva_event_organizer_accounts (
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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_org_username
  ON bva_event_organizer_accounts (username);

CREATE TABLE IF NOT EXISTS bva_event_organizer_sessions (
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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_event_org_sess_token
  ON bva_event_organizer_sessions (token_hash);

CREATE INDEX IF NOT EXISTS idx_bva_event_org_sess_user
  ON bva_event_organizer_sessions (username);

CREATE INDEX IF NOT EXISTS idx_bva_event_org_sess_exp
  ON bva_event_organizer_sessions (expires_at);

CREATE TABLE IF NOT EXISTS bva_event_checkin_requests (
  request_id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES bva_events(event_id) ON DELETE CASCADE,
  membership_code_ref TEXT NOT NULL,
  outcome TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bva_event_checkin_req_event
  ON bva_event_checkin_requests (event_id, created_at);
