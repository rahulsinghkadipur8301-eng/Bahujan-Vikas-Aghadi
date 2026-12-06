# 14 — BVA Production Readiness Scorecard (20 Dimensions)

**Scoring Policy:** Strict evidence-based scoring (`0` = absent/broken, `5` = partial/unverified at scale, `10` = verified, load-tested, hardened enterprise standard). Subjective scores are **not** claims of verified security or tested capacity.

---

## 1. 20-Dimension Evidence-Backed Scorecard

| # | Dimension | Score (/10) | Concrete Verified Evidence |
|---|-----------|-------------|----------------------------|
| 1 | **Architecture Clarity & Deployment Alignment** | **4.5 / 10** | Clean modular Express/Drizzle/React design, **but** live Vercel still points to Neon while Cloud Run unification is undeployed (`split-brain`). |
| 2 | **Database Schema & Relational Integrity** | **4.5 / 10** | Strong ACID registration & revision tables, **but** 22 indexes on `bva_memberships`, duplicate unique indexes on 8 tables, missing FKs on 6 child tables, and 3 unused legacy tables. |
| 3 | **Database Capacity & Connection Pooling** | **2.0 / 10** | Measured `max_connections = 50`, `shared_buffers = 128 MB` vs `PG_POOL_MAX = 20` (3 instances exhaust DB); Base64 photos in PG unviable past 50k–1L. |
| 4 | **Query Scalability at 35 Lakh Rows** | **2.5 / 10** | Leading-wildcard `ILIKE '%search%'` + `OFFSET` in `/ops`, `COUNT(DISTINCT)` on every event scan, unpartitioned verification/audit logs. |
| 5 | **Registration Performance** | **4.0 / 10** | Atomic 5-table insert with idempotency key & collision retry works cleanly locally, **but** unverified (`NOT TESTED`) under load, writes Base64 photo + 22 indexes per insert, no Turnstile/bot protection. |
| 6 | **QR Verification Performance** | **3.5 / 10** | Fast on 1 row locally, **but** writes synchronously to `bva_qr_verifications` on every public read, serves Base64 from PG, has no Redis cache, and is `NOT TESTED` under load. |
| 7 | **Event Scanning Reliability** | **5.5 / 10** | Strong PostgreSQL `ON CONFLICT DO NOTHING` atomic deduplication + `clientRequestId` idempotency + honest `503` retry UX; **deducted** for `COUNT(DISTINCT)` per scan, unmaintained `jsQR`, shared organizer account, and zero real-device iOS/Android testing. |
| 8 | **Authentication Security** | **5.0 / 10** | Solid `scrypt` + `SHA-256` session hashes + `HttpOnly` cookies + TOTP support; **deducted** for 2nd `system_owner` missing MFA (`mfa_enabled = false`), `SQL_PASSWORD` crypto key fallback, and single shared event organizer login without MFA. |
| 9 | **Authorization Security (RBAC)** | **7.0 / 10** | Server-side `requireVerifiedStaff` + granular `requirePermission(...)` matrix + event organizer privilege isolation; **deducted** for missing `expectedRecordVersion` requirement and unwatermarked/uncapped bulk exports. |
| 10 | **Personal Data Protection (Privacy / DPDP)** | **3.5 / 10** | Good mobile hashing (`scrypt` + `last4` masking); **severe deduction** for enumerable 5-char `BVA-XXXXX` (10.4% hit rate at 35L), unauthenticated public photo URLs, unsigned QR codes, and missing DPDP erasure/retention governance. |
| 11 | **Infrastructure Security** | **3.0 / 10** | No Cloud Armor WAF, in-memory-only rate limiters, missing CSP/HSTS headers, 6 `bun audit` CVEs (including unused `@google/genai`), unpinned `Dockerfile`, TCP `rejectUnauthorized: false`, and `UNKNOWN` GCP IAM/VPC posture. |
| 12 | **Backup & Disaster Recovery** | **2.0 / 10** | `scripts/sre/dr-pitr-runbook.sh` exists, **but** live Cloud SQL backups, PITR, HA, and Deletion Protection are `UNKNOWN` and zero restore drills have been executed. |
| 13 | **Error Handling & Failure Safety** | **5.0 / 10** | Honest API error codes & registration idempotency; **deducted** for missing global React `ErrorBoundary`, orphan photo commit bug on edit conflict (`opsMembersV7Router.ts:892-922`), non-transactional check-in side effects, and silent `.catch(() => {})`. |
| 14 | **Monitoring, Logging & Alerting** | **2.5 / 10** | App-level `bva_ops_audit_logs` & `bva_ops_telemetry_events` exist in DB, **but** zero verified GCP Cloud Monitoring dashboards, slow-query alerts, SIEM sinks, error tracking, or billing alerts. |
| 15 | **Deployment Reliability & CI/CD** | **2.5 / 10** | Zero `.github/workflows` CI/CD, unpinned `Dockerfile` (`npm install` without lockfile + runtime `tsx`), active Neon/Cloud SQL split-brain, and 1 failing unit test (`129/130`). |
| 16 | **Mobile Compatibility & Frontend Performance** | **3.0 / 10** | Responsive Tailwind layouts exist, **but** main JS bundle is **4.29 MB (1.12 MB gzip)**, `public/` holds **87 MB** unoptimized videos/PNGs, 3 overlapping animation libs + Three.js load eagerly, and iOS/Android real-device QA is `NOT TESTED`. |
| 17 | **Testing Coverage** | **4.0 / 10** | **130 unit tests** exist (129 pass, **1 fail**); **0** executed staging k6 load tests, **0** automated E2E browser tests in CI, **0** penetration tests, **0** real-device mobile tests. |
| 18 | **Cost Efficiency** | **3.5 / 10** | Low dev idle cost today, **but** current Base64-in-PG + 87 MB Vercel static media design will trigger massive avoidable Cloud SQL & Vercel bandwidth bills at scale. |
| 19 | **Operational Documentation** | **7.5 / 10** | Rich internal docs (`docs/UNIFIED_CLOUD_SQL_DEPLOYMENT.md`, `BVA_SYSTEM_7_0_GUIDE.md`, and now `/docs/audit/01–16`), though runbooks are untested in live ops. |
| 20 | **Readiness for 35 Lakh Membership Records** | **2.0 / 10** | Fundamentally unready today without GCS photo offloading, Cloud SQL scaling + PgBouncer, index/query redesign, signed QR tokens, WAF/Turnstile, and 35L staging load verification. |

**Overall Weighted Average:** **3.8 / 10**

---

## 2. Final Production Readiness Status Verdict

### Selected Status: **NOT READY** *(for public launch, campaign spikes, or 35 lakh members)*

**Precise Justification:**
1. **Active Split-Brain:** The live Vercel domain (`bahujan-vikas-aghadi.vercel.app`) is NOT connected to the authoritative original Cloud SQL database yet.
2. **Immediate Scaling Cliff:** Live Cloud SQL has `max_connections = 50` and `128 MB` `shared_buffers` against `PG_POOL_MAX = 20`, guaranteeing outage under light concurrent load.
3. **Unacceptable Citizen Privacy & Abuse Exposure:** Enumerable `BVA-XXXXX` IDs + unauthenticated member photos + unsigned QR codes + zero CAPTCHA + process-local rate limiters + 1 `system_owner` without MFA cannot safely accept real public citizen registrations.
4. **Unverified Recovery & Scale:** Backups/PITR/Deletion Protection are `UNKNOWN`, and load tests / DR drills / real-device mobile QA are `NOT TESTED`.

**Path to Next Statuses:**
- **PILOT READY (< 5,000 invited members):** Achievable in **1–2 weeks** by completing Stage 1 (Cloud Run cutover, Cloud SQL 2vCPU/8GB + PITR + Deletion Protection, MFA on all owners, Secret Manager keys, fix failing unit test).
- **LIMITED PRODUCTION READY (up to 1–2 lakh members):** Achievable in **3–5 weeks** by completing Stage 2 (GCS photos, Turnstile + Redis rate limits, signed QR tokens, frontend code-splitting/media CDN, pentest).
- **HIGH-SCALE READY (35 lakh members):** Achievable in **8–12 weeks** by completing Stages 3–5 + passing all 6 empirical 35L proof gates.
