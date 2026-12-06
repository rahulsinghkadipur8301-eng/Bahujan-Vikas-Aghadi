# 09 — BVA Backup, Business Continuity & Disaster Recovery Audit

**Current Verification Status:** **UNKNOWN / NOT TESTED.** Because `gcloud` and GCP Console IAM are inaccessible inside this sandbox, the live Cloud SQL instance's backup schedule, Point-in-Time Recovery (PITR) transaction log retention, Regional High Availability (`REGIONAL` vs `ZONAL`), and **Deletion Protection** flag are **UNVERIFIED**. While `scripts/sre/dr-pitr-runbook.sh` exists in the repository (107 lines, staging-safe), **no restore drill has ever been executed or timed**.

---

## 1. Target RPO & RTO Objectives (By Deployment Stage)

| Metric | Current Verified State | Minimum Safe Production (Stage 1–2) | 35 Lakh Enterprise Target (Stage 4–5) |
|--------|------------------------|-------------------------------------|---------------------------------------|
| **RPO (Max Data Loss)** | **UNKNOWN** | **≤ 5 minutes** (PITR WAL archiving) | **≤ 1 minute** (PITR + synchronous HA standby) |
| **RTO (Max Recovery Time)** | **UNKNOWN** (Base64 photos would make 35L restore take 3–8+ hrs) | **≤ 60 minutes** (PITR clone + cutover) | **≤ 15 minutes** (Regional HA failover < 2 min; PITR clone < 30 min with photos in GCS) |
| **Backup Encryption** | **UNKNOWN** | Google-managed AES-256 (or CMEK in Cloud KMS) | CMEK + locked retention policy (Bucket Lock / WORM) |
| **Offsite / Cross-Region Copy** | **UNKNOWN** | Nightly encrypted `pg_dump`/export to `asia-south2` (Delhi) GCS | Automated daily export + dual-region GCS bucket for member photos |
| **Restore Drill Cadence** | **Never Executed** | Monthly automated staging restore + integrity SQL verification | Monthly timed PITR drill + quarterly failover game day |

---

## 2. All 11 Disaster Scenarios — Impact, Detection & Recovery Playbook

| # | Disaster Scenario | Current Impact | Recovery Strategy & Required Safeguard |
|---|-------------------|----------------|----------------------------------------|
| 1 | **Cloud SQL Instance Crash / Zone Outage** | Total dynamic API outage (`503`) | Enable Cloud SQL **Regional HA** (`availabilityType: REGIONAL`) for automatic < 2 min zone failover; serve read-only notice on SPA during switchover. |
| 2 | **Accidental `DELETE` / Corrupt Update on `bva_memberships`** | Permanent data corruption if PITR off | Enable **7–14 day PITR**; clone instance to timestamp 1 minute before corruption using `scripts/sre/dr-pitr-runbook.sh`; verify row counts and surgically restore affected rows. |
| 3 | **Accidental Cloud SQL Instance Deletion** | **CATASTROPHIC LOSS** if unguarded | Enable **Cloud SQL Deletion Protection** + GCP Organization Policy denying `sql.instances.delete` + daily encrypted export to separate backup GCP project (WORM bucket lock). |
| 4 | **Bad Schema Migration / Accidental `drizzle-kit push`** | Table/column loss or lock outage | Ban `drizzle-kit push` in prod; enforce additive versioned SQL migrations in CI; mandatory on-demand Cloud SQL backup immediately before any prod migration. |
| 5 | **Cloud Run Bad Deployment / Crash Loop** | API `500`/`503` across all endpoints | Cloud Run instant traffic rollback (`gcloud run services update-traffic --to-revisions=PREVIOUS=100`); automated healthcheck gating on `/api/health`. |
| 6 | **Vercel Outage or Misconfigured Proxy (`api/index.ts`)** | Public site unreachable | Keep `dist/` mirror ready on GCS + Cloud CDN fallback; move `/api/*` to direct custom domain (`api.bva.org.in`) so API survives Vercel outages. |
| 7 | **Neon vs. Cloud SQL Split-Brain (ACTIVE TODAY)** | Registrations written to wrong DB | Immediately cut over Vercel -> Cloud Run -> Cloud SQL; export any legitimate Neon rows via verified SQL reconciliation; put Neon into read-only freeze for 30 days before deletion. |
| 8 | **GCS Photo Bucket Deletion / Corruption (Post-Migration)** | Broken member card photos | Enable **GCS Object Versioning + Soft Delete (14 days) + Uniform Bucket-Level Access** + dual-region/cross-region replication (`asia-south1` + `asia-south2`). |
| 9 | **Compromised `system_owner` Credentials / Insider Sabotage** | Mass PII export, status revocation, or staff lockout | Mandatory TOTP MFA + hardware key backup; immutable audit logs streamed to separate security GCP project; emergency break-glass revoke script invalidating all `bva_staff_sessions`. |
| 10 | **Secret Rotation Breakage (`SQL_PASSWORD` / `OPS_MFA_ENCRYPTION_KEY`)** | All staff MFA locked out if coupled | Decouple keys in Google Secret Manager with versioned key support (`v1`/`v2` decryption ring) before rotating any secret. |
| 11 | **Massive DDoS / Campaign Bot Flood** | Service collapse & runaway cloud bill | Cloud Armor WAF auto-throttling + Cloudflare Turnstile + Cloud Run `max-instances` cap + GCP Billing Budget caps/alerts (50%/80%/100%). |

---

## 3. Mandatory Pre-Launch DR Verification Procedure

Before onboarding real citizens:
1. Run `gcloud sql instances describe` on the production Cloud SQL instance and archive proof of: `deletionProtectionEnabled: true`, `availabilityType: REGIONAL`, `backupConfiguration.enabled: true`, `pointInTimeRecoveryEnabled: true`, `transactionLogRetentionDays >= 7`.
2. Execute `scripts/sre/dr-pitr-runbook.sh` against an isolated staging clone and log the **measured backup time, measured PITR clone RTO, and 6-check SQL reconciliation output** (0 duplicate codes, 0 orphan referrals, 0 orphan photos, 0 accounting diff).
3. Define clear **Escalation & Ownership**: Primary Incident Commander (Lead Engineer/SRE), Client Political Ops Liaison (for maintenance announcements), and GCP Billing/IAM Owner (break-glass project admin).
