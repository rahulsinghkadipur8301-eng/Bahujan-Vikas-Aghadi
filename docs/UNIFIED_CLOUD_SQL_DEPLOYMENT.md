# BVA Unified Architecture — One Original Google Cloud SQL Production Database

This runbook deploys the **shared BVA production API** to **Google Cloud Run**, attaches it securely to your **ONE original Google Cloud SQL PostgreSQL database**, routes **Vercel** (`https://bahujan-vikas-aghadi.vercel.app/api/*`) to Cloud Run, and keeps **Google AI Studio** aligned without ever creating or migrating production records to Neon.

---

## 1. Prerequisites & Safety Guardrails

- **Do NOT delete Neon yet.** Keep Neon untouched as an inactive fallback until Step 6 passes 100% on live Vercel.
- **Zero automatic schema pushes during Vercel builds.** `vercel.json` runs `npm run build` only, and `scripts/vercel-db-push.mjs` is guarded.
- **Database schema status:** All 35 tables — including Memberships, Photos, Wards, Referrals, Staff Ops, and Event Attendance (`bva_events`, `bva_event_attendance`, `bva_event_checkin_requests`, `bva_event_organizer_accounts`, `bva_event_organizer_sessions`, `bva_event_scan_events`) — are **already present** in your original Cloud SQL database (`cloud_sql_development_database`), with `BVA-1P22N` (1 member, 1 photo) and 2 `system_owner` staff accounts preserved intact.

---

## 2. Step 1 — Take & Verify an On-Demand Google Cloud SQL Backup FIRST

Run these commands in Google Cloud Shell (or any terminal logged into your GCP project `starlit-bird-b7cvm`):

```bash
export GCP_PROJECT="starlit-bird-b7cvm"
gcloud config set project "$GCP_PROJECT"

# 1. Identify your original Cloud SQL PostgreSQL instance name and connectionName:
gcloud sql instances list --format="table(name,region,databaseVersion,connectionName,state)"

# Set these from the output above:
export SQL_INSTANCE_NAME="<YOUR_INSTANCE_NAME>"
export SQL_REGION="<YOUR_INSTANCE_REGION>"           # e.g. asia-south1 or asia-east1
export CLOUD_SQL_CONN="<PROJECT>:<REGION>:<INSTANCE>"

# 2. Take an on-demand managed backup BEFORE any deployment or migration change:
gcloud sql backups create \
  --instance="$SQL_INSTANCE_NAME" \
  --description="Pre-unification backup before Cloud Run + Vercel cutover"

# 3. Verify the backup succeeded:
gcloud sql backups list --instance="$SQL_INSTANCE_NAME" --limit=5
```

Confirm the latest backup shows `STATUS = SUCCESSFUL` before continuing.

---

## 3. Step 2 — Store Production Secrets in Google Secret Manager

Never commit database passwords or cryptographic secrets to Git or frontend code.

```bash
# Enable required APIs (idempotent):
gcloud services enable run.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com

# Create secrets (paste each secret value securely when prompted, or pipe from a secure password manager):
printf '%s' '<YOUR_CLOUD_SQL_PASSWORD>' | gcloud secrets create bva-sql-password --data-file=-
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create bva-membership-token-secret --data-file=-
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create bva-ops-master-secret --data-file=-
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create bva-proxy-shared-secret --data-file=-
printf '%s' '<YOUR_EVENT_ORGANIZER_PASSWORD>' | gcloud secrets create bva-event-organizer-password --data-file=-
```

Grant your Cloud Run runtime service account access to both **Cloud SQL Client** (`roles/cloudsql.client`) and **Secret Manager Secret Accessor** (`roles/secretmanager.secretAccessor`):

```bash
export PROJECT_NUMBER=$(gcloud projects describe "$GCP_PROJECT" --format='value(projectNumber)')
export RUN_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

gcloud projects add-iam-policy-binding "$GCP_PROJECT" \
  --member="serviceAccount:${RUN_SA}" \
  --role="roles/cloudsql.client"

gcloud projects add-iam-policy-binding "$GCP_PROJECT" \
  --member="serviceAccount:${RUN_SA}" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 4. Step 3 — Deploy the Shared Production API to Google Cloud Run

From the root of your repository (which now contains the production `Dockerfile` and `.dockerignore`):

```bash
gcloud run deploy bva-unified-api \
  --source . \
  --region="$SQL_REGION" \
  --platform=managed \
  --allow-unauthenticated \
  --add-cloudsql-instances="$CLOUD_SQL_CONN" \
  --port=8080 \
  --min-instances=0 \
  --max-instances=10 \
  --memory=512Mi \
  --timeout=60 \
  --set-env-vars="NODE_ENV=production,API_ONLY=true,BVA_DB_MODE=cloudsql,CLOUD_SQL_CONNECTION_NAME=${CLOUD_SQL_CONN},SQL_DB_NAME=cloud_sql_development_database,SQL_USER=ai_studio_admin,PUBLIC_SITE_ORIGIN=https://bahujan-vikas-aghadi.vercel.app,ALLOWED_ORIGINS=https://bahujan-vikas-aghadi.vercel.app,EVENT_ORGANIZER_USERNAME=bva_events,BVA_REQUIRE_PROXY_SECRET=false" \
  --set-secrets="SQL_PASSWORD=bva-sql-password:latest,MEMBERSHIP_TOKEN_SECRET=bva-membership-token-secret:latest,OPS_MASTER_SECRET=bva-ops-master-secret:latest,BVA_PROXY_SHARED_SECRET=bva-proxy-shared-secret:latest,EVENT_ORGANIZER_PASSWORD=bva-event-organizer-password:latest"
```

Copy the deployed Cloud Run HTTPS URL printed at the end (for example `https://bva-unified-api-xxxx.a.run.app`), and verify it directly first:

```bash
node scripts/verify-cloud-sql-unified.mjs --url "https://<YOUR_CLOUD_RUN_URL>"
```

All 7 checks must return `PASS` with `provider=google_cloud_sql` and `transport=unix_socket`.

---

## 5. Step 4 — Connect Vercel to the Shared Cloud Run API (Zero Neon Usage)

1. Open **Vercel Dashboard -> Project `bahujan-vikas-aghadi` -> Settings -> Environment Variables**.
2. Add these server-side variables for **Production** (and Preview if desired):
   - `CLOUD_RUN_API_URL` = `https://<YOUR_CLOUD_RUN_URL>` (exact HTTPS origin, no trailing slash)
   - `BVA_PROXY_SHARED_SECRET` = *(same secret value stored in `bva-proxy-shared-secret` in Google Secret Manager)*
3. Leave legacy Neon variables untouched for now (do **not** delete Neon yet). Because `api/index.ts` on Vercel now proxies 100% of `/api/*` requests strictly to `CLOUD_RUN_API_URL` and never opens a Postgres pool, **no Vercel API route can touch Neon**.
4. Push this commit to GitHub to trigger a clean Vercel deployment (`npm run build` only — zero schema pushes).

---

## 6. Step 5 — Google AI Studio Authorized Integration Testing

- By default, AI Studio's local Express server (`server.ts`) already connects to the original Cloud SQL database via `SQL_HOST` Unix socket.
- To avoid altering production data during experimental UI or schema work, use a **separate staging Cloud SQL database** for experimental development.
- For controlled, authorized read/integration verification against the deployed Cloud Run API from a frontend preview, set `VITE_API_BASE_URL=https://<YOUR_CLOUD_RUN_URL>` and include that preview's exact HTTPS origin in Cloud Run's `ALLOWED_ORIGINS` list (never `*`).

---

## 7. Step 6 — Live Production Verification Checklist (Required Before Removing Neon)

Run the automated read-only verifier against the live Vercel domain:

```bash
node scripts/verify-cloud-sql-unified.mjs --url "https://bahujan-vikas-aghadi.vercel.app"
```

Verify every item below on `https://bahujan-vikas-aghadi.vercel.app`:

1. `/api/health` returns `200`, `database.provider = "google_cloud_sql"`, `database.transport = "unix_socket"`, and response header `x-bva-backend-route: cloud-run-proxy`.
2. `/api/memberships/BVA-1P22N` returns `200` with `Hitendra Thakur` and member photo loads cleanly.
3. Open **Restricted Access** (`/ops`) — login screen appears (not first-time signup) and authenticates existing `system_owner` staff accounts from original Cloud SQL.
4. Register a test member (or verify registration flow) and confirm it appears immediately in both Vercel `/ops` and original Cloud SQL.
5. Open **Event QR Scanner** (`/event/login`), create an event, scan `BVA-1P22N`, confirm live attendance count increments, and download Excel/PDF/CSV reports.
6. Confirm zero queries hit Neon in Neon's monitoring dashboard.

---

## 8. Step 7 — Safe Post-Verification Cleanup (ONLY After Step 6 Succeeds)

1. Once all 6 live verification checks pass, optionally enable `BVA_REQUIRE_PROXY_SECRET=true` on Cloud Run if you want to restrict `/api/*` exclusively to Vercel (note: leave `false` if authorized AI Studio browser previews call Cloud Run directly via `VITE_API_BASE_URL`).
2. Remove the unused `DATABASE_URL` / `POSTGRES_URL*` Neon environment variables from Vercel Project Settings.
3. Only after observing stable production traffic for 24–48 hours, disconnect/delete the old Neon project.
