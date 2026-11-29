-- Migration 001: Create BVA voluntary membership records table
-- Stores server-issued nonsequential Crockford Base32 membership codes with
-- idempotent creation support and separated internal contact storage.

CREATE TABLE IF NOT EXISTS bva_memberships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  membership_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  locality TEXT NOT NULL,
  address TEXT NOT NULL,
  card_language TEXT NOT NULL CHECK (card_language IN ('mr', 'en', 'hi')),
  photo_data_url TEXT NOT NULL,
  consent_voluntary INTEGER NOT NULL CHECK (consent_voluntary = 1),
  consent_public_card INTEGER NOT NULL CHECK (consent_public_card = 1),
  issued_at TEXT NOT NULL,
  created_ip_hash TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_memberships_code
  ON bva_memberships (membership_code);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bva_memberships_idempotency
  ON bva_memberships (idempotency_key);
