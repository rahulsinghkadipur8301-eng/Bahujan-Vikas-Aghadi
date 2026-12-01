#!/usr/bin/env bash
# ==============================================================================
# BVA Membership System 5.0 — Staging Cloud SQL Disaster Recovery & PITR Runbook
# ==============================================================================
# SAFETY: NEVER run against production! Requires explicit staging instance names
# and BVA_CONFIRM_STAGING_DR=YES.
#
# Usage:
#   BVA_CONFIRM_STAGING_DR=YES \
#   STAGING_PROJECT_ID="your-gcp-staging-project" \
#   STAGING_SOURCE_INSTANCE="bva-membership-staging-pg" \
#   STAGING_RESTORE_INSTANCE="bva-membership-staging-dr-verify" \
#   STAGING_DB_NAME="bva_staging_500k" \
#   bash scripts/sre/dr-pitr-runbook.sh
# ==============================================================================

set -euo pipefail

if [[ "${BVA_CONFIRM_STAGING_DR:-}" != "YES" ]]; then
  echo "SAFETY ABORT: Set BVA_CONFIRM_STAGING_DR=YES before running this staging DR drill." >&2
  exit 1
fi

: "${STAGING_PROJECT_ID:?Set STAGING_PROJECT_ID}"
: "${STAGING_SOURCE_INSTANCE:?Set STAGING_SOURCE_INSTANCE}"
: "${STAGING_RESTORE_INSTANCE:?Set STAGING_RESTORE_INSTANCE}"
: "${STAGING_DB_NAME:?Set STAGING_DB_NAME}"

if [[ "${STAGING_SOURCE_INSTANCE}" == *"prod"* || "${STAGING_RESTORE_INSTANCE}" == *"prod"* || "${STAGING_DB_NAME}" == *"prod"* ]]; then
  echo "SAFETY ABORT: Refusing to run DR script against any identifier containing 'prod'." >&2
  exit 1
fi

echo "[1/5] Checking Cloud SQL backup & PITR configuration on ${STAGING_SOURCE_INSTANCE}..."
gcloud sql instances describe "${STAGING_SOURCE_INSTANCE}" \
  --project="${STAGING_PROJECT_ID}" \
  --format="json(settings.backupConfiguration,settings.availabilityType,databaseVersion,region)"

echo "[2/5] Triggering on-demand staging backup..."
START_BACKUP=$(date +%s)
gcloud sql backups create \
  --instance="${STAGING_SOURCE_INSTANCE}" \
  --project="${STAGING_PROJECT_ID}" \
  --description="BVA-5.0-SRE-DR-Drill-$(date -u +%Y%m%dT%H%M%SZ)"
END_BACKUP=$(date +%s)
echo "Backup completed in $((END_BACKUP - START_BACKUP)) seconds."

PITR_TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
echo "[3/5] Performing Point-in-Time Recovery (PITR) clone to isolated instance ${STAGING_RESTORE_INSTANCE} at ${PITR_TIMESTAMP}..."
START_RESTORE=$(date +%s)
gcloud sql instances clone "${STAGING_SOURCE_INSTANCE}" "${STAGING_RESTORE_INSTANCE}" \
  --project="${STAGING_PROJECT_ID}" \
  --point-in-time="${PITR_TIMESTAMP}"
END_RESTORE=$(date +%s)
echo "Measured PITR Clone RTO: $((END_RESTORE - START_RESTORE)) seconds."

echo "[4/5] Post-Restore Integrity Verification SQL Checklist (execute against ${STAGING_RESTORE_INSTANCE}/${STAGING_DB_NAME}):"
cat <<'SQL'
-- 1. Total records & zero duplicate membership codes
SELECT
  COUNT(*) AS total_memberships,
  COUNT(DISTINCT membership_code) AS distinct_membership_codes,
  COUNT(*) - COUNT(DISTINCT membership_code) AS duplicate_codes
FROM bva_memberships;

-- 2. Global referral code registry uniqueness
SELECT
  COUNT(*) AS total_codes,
  COUNT(DISTINCT code) AS distinct_codes,
  COUNT(*) - COUNT(DISTINCT code) AS duplicate_registry_codes
FROM bva_referral_codes;

-- 3. Strict 4-source enrollment accounting reconciliation (diff MUST be 0)
WITH agg AS (
  SELECT
    COUNT(*) AS total_issued,
    COUNT(*) FILTER (WHERE primary_enrollment_source = 'DIRECT') AS direct_cnt,
    COUNT(*) FILTER (WHERE primary_enrollment_source = 'WARD_REPRESENTATIVE') AS rep_cnt,
    COUNT(*) FILTER (WHERE primary_enrollment_source = 'MEMBER_REFERRAL') AS mem_cnt,
    COUNT(*) FILTER (WHERE primary_enrollment_source = 'NAMED_PERSON_REFERRAL') AS named_cnt
  FROM bva_memberships
)
SELECT *, (total_issued - (direct_cnt + rep_cnt + mem_cnt + named_cnt)) AS reconciliation_diff
FROM agg;

-- 4. Zero orphan referral attribution records
SELECT COUNT(*) AS orphan_referral_records
FROM bva_referral_records rr
LEFT JOIN bva_memberships m ON m.membership_code = rr.new_membership_code
WHERE m.membership_code IS NULL;

-- 5. Zero orphan member photo keys
SELECT COUNT(*) AS orphan_photo_refs
FROM bva_memberships m
LEFT JOIN bva_member_photos p ON p.object_key = m.photo_object_key
WHERE p.object_key IS NULL;

-- 6. Audit logs & staff accounts preserved
SELECT
  (SELECT COUNT(*) FROM bva_ops_audit_logs) AS audit_log_rows,
  (SELECT COUNT(*) FROM bva_staff_accounts) AS staff_account_rows,
  (SELECT COUNT(*) FROM bva_wards) AS verified_ward_rows;
SQL

echo "[5/5] Remember to delete the temporary DR clone instance after verification:"
echo "  gcloud sql instances delete ${STAGING_RESTORE_INSTANCE} --project=${STAGING_PROJECT_ID}"
