# 12 — BVA Future Risk Register, Failure Timeline & Monitoring Specification

---

## 1. Master Prioritized Risk Register

| Risk ID | Category | Finding | Verified Evidence | Severity | Likelihood | Impact | Affected Module | Remediation | Effort | Est. Cost | Priority | Verification |
|---------|----------|---------|-------------------|----------|------------|--------|-----------------|-------------|--------|-----------|----------|--------------|
| **RSK-01** | Deployment | Live Vercel still connected to Neon (split-brain DB) | Live probe: `BVA-1P22N` -> 404 on Vercel vs 200 on Cloud SQL | **CRITICAL** | **Active** | Data split/loss | `api/index.ts`, Vercel, Cloud Run | Deploy Cloud Run, set `CLOUD_RUN_API_URL`, verify parity, freeze Neon | 1–2 days | Low | **P0** | `scripts/verify-cloud-sql-unified.mjs` 7/7 pass on live URL |
| **RSK-02** | Database | `max_connections=50` vs `PG_POOL_MAX=20` & 128 MB RAM | Live `pg_settings` + `src/db/index.ts:111` | **CRITICAL** | Certain on spike | Site-wide `503` | `src/db/index.ts`, Cloud SQL | Upgrade Cloud SQL + add PgBouncer + set `PG_POOL_MAX=5` | 2–3 days | Medium | **P0** | k6 150 RPS test with <60% pool usage |
| **RSK-03** | Storage | Base64 photos inside PG (`1.34×` bloat -> 735 GB–2.17 TB at 35L) | `bva_member_photos.data_base64` (42.2 KB avg) | **CRITICAL** | Certain at >1L | Unviable cost + multi-hr restore | `postgresMembershipStore.ts`, `membershipApiRouter.ts` | Dual-write & migrate photos to private GCS + signed URLs | 1–2 wks | Low (saves ₹9L+/yr) | **P0** | 0 Base64 rows left; SHA-256 checksum match |
| **RSK-04** | Security | `BVA-XXXXX` enumeration (10.4% hit rate at 35L) + public photo leak | `membershipApiRouter.ts:230, 486` | **CRITICAL** | High | Mass member scraping | `membershipApiRouter.ts`, QR generator | Longer IDs + HMAC/Ed25519 QR signatures + private GCS URLs + WAF | 1 wk | Low | **P0** | Automated enumeration test blocked (`403`/`429`) |
| **RSK-05** | Security | In-memory rate limiters + zero CAPTCHA/Turnstile on registration | `membershipSecurity.ts`, `eventPortalRouter.ts` | **CRITICAL** | High | Bot spam flood & DoS | Rate limiters, registration UI/API | Add Cloudflare Turnstile + Redis rate limiter + Cloud Armor | 4–5 days | Low ($15–$50/mo) | **P0** | Multi-instance burst test enforces exact global limits |
| **RSK-06** | Security | `SQL_PASSWORD` crypto fallback & 2nd `system_owner` missing MFA | `opsCrypto.ts:8-17`, live `bva_staff_accounts` | **HIGH** | Medium | Account takeover / MFA lockout | `opsCrypto.ts`, `membershipSecurity.ts`, `opsRouter.ts` | Fail-closed Secret Manager keys; mandate MFA on all staff | 2 days | Negligible | **P0** | Startup fails if secret missing; MFA required for all owners |
| **RSK-07** | Database | 22 indexes on `bva_memberships`, dup indexes (8 tables), `ILIKE`/`OFFSET` | `pg_indexes`, `opsMembersV7Router.ts:149` | **HIGH** | Certain at >2L | Search timeouts & write bloat | `src/db/schema.ts`, `opsMembersV7Router.ts` | Drop dup/excess indexes; add `pg_trgm` + cursor pagination | 1 wk | Negligible | **P1** | `EXPLAIN ANALYZE` <50 ms at 35L synthetic rows |
| **RSK-08** | Event Ops | `COUNT(DISTINCT)` on every scan + single shared organizer login | `eventPortalRouter.ts:1032`, `bva_event_organizer_accounts` | **HIGH** | High at rallies | Scanner stalls & attendance fraud | `eventPortalRouter.ts`, Event Portal | Atomic counter column + individual volunteer scanner accounts + photo display | 1 wk | Negligible | **P1** | k6 250-scanner test <250 ms p95; per-volunteer audit log |
| **RSK-09** | Frontend | 4.29 MB main JS bundle + 87 MB unoptimized `public/` media | Vite prod build + `public/` scan | **HIGH** | Certain | Mobile bounce & Vercel bandwidth overage | `App.tsx`, `vite.config.ts`, `public/` | Lazy-split 3D/Ops/PDF; WebP/AVIF; move videos to Cloud CDN/GCS | 1 wk | Saves egress | **P1** | Main JS <80 kB gzip; Lighthouse mobile >85 |
| **RSK-10** | Resilience | Unverified Cloud SQL backups, PITR, HA & Deletion Protection | Sandbox `UNKNOWN`; DR script `NOT TESTED` | **CRITICAL** | Low-Med | Permanent data loss | GCP Cloud SQL + `scripts/sre/dr-pitr-runbook.sh` | Enable HA, PITR, Deletion Protection, cross-region export; run drill | 2–3 days | Medium | **P0** | Signed DR drill report with measured RTO/RPO |
| **RSK-11** | Integrity | Optional `expectedRecordVersion` + orphan photo commit on conflict | `opsMembersV7Router.ts:587, 892-922` | **MEDIUM** | Medium | Silent overwrites & orphan blobs | `opsMembersV7Router.ts` | Require `expectedRecordVersion`; throw inside tx to roll back | 1 day | Negligible | **P1** | Concurrency unit test proves 409 + 0 orphan photos |
| **RSK-12** | Integrity | Missing FKs on 6 child tables + 1 failing unit test (`129/130`) | Live catalog (13 FKs / 35 tables) + test run | **MEDIUM** | Medium | Referential drift | `src/db/schema.ts`, unit tests | Fix failing test; add additive FK constraints + GitHub Actions CI | 3 days | Negligible | **P1** | 100% tests pass in CI; 0 orphan rows |
| **RSK-13** | Supply Chain | 6 `bun audit` CVEs + unused `@google/genai` + unpinned `Dockerfile` | `bun audit` (`cross-spawn`, `ws`, `grpc-js`) | **MEDIUM** | Medium | Vulnerable deps & build drift | `package.json`, `Dockerfile` | Remove `@google/genai` & `better-sqlite3`; patch deps; `npm ci` multi-stage Docker | 2 days | Negligible | **P1** | 0 Critical/High `audit` issues; reproducible Docker image |
| **RSK-14** | Privacy/Legal | DPDP Act 2023 citizen data governance gaps | `bva_memberships` PII fields | **HIGH** | Medium | Regulatory / reputational exposure | Registration UI, `/ops`, Privacy Policy | Legal counsel review; consent versioning, erasure workflow, breach SOP | 2–3 wks | Legal fee | **P1** | Legal sign-off + tested deletion/anonymization flow |
| **RSK-15** | Frontend | No global React ErrorBoundary; `tsconfig` strict mode off; `jsQR` unmaintained | `App.tsx`, `tsconfig.json`, `package.json` | **MEDIUM** | Medium | White-screen crashes & slow QR scan | Frontend root + `EventMobileQrScanner` | Add root `ErrorBoundary`, enable `strict`, upgrade QR decoder to `BarcodeDetector`/WASM | 3–4 days | Negligible | **P2** | Real iPhone & budget Android QA sign-off |

---

## 2. Failure Horizon Prediction (If Deployed As-Is Without Fixes)

- **Month 1 (Pilot / Soft Launch):** Split-brain Neon vs Cloud SQL confusion causes lost/missing cards (`404`); single campaign post exhausts `max_connections = 50`; budget Android phones struggle with 4.29 MB JS + 18 MB video.
- **Month 3 (~50k–1L Members):** Base64 photos bloat Cloud SQL beyond 15–20 GB, exhausting 128 MB `shared_buffers`; admin `ILIKE` search slows to >5 seconds; bots exploit un-CAPTCHA'd registration.
- **Month 6 (~3L–5L Members):** First major rally stalls as 50+ volunteer phones hit `COUNT(DISTINCT)` bottleneck; shared organizer password leaks causing attendance disputes; Vercel bandwidth bills spike from 87 MB media.
- **Year 1 (~10L Members):** PostgreSQL storage crosses 200+ GB (Base64), backup/PITR costs surge, `OFFSET` pagination times out (`15s` statement timeout), `BVA-XXXXX` scraping exposes citizen names/photos publicly.
- **Year 3–5 (35L+ Members):** Unpartitioned `bva_qr_verifications` & `bva_ops_audit_logs` hit tens of millions of rows causing autovacuum wraparound risk, unviable TB-scale Cloud SQL costs, and severe regulatory risk under Indian data protection enforcement.

---

## 3. Production Monitoring, Logging & Alerting Specification (Part 18)

### Mandatory Dashboards (Google Cloud Monitoring + Error Reporting)
1. **Database Health Dashboard:** Active/waiting connections vs `max_connections`, PgBouncer pool saturation, CPU %, RAM/cache hit ratio (`>99%`), disk utilization & IOPS, replication lag (ms), top 10 slow queries (`pg_stat_statements`), dead tuple ratio / autovacuum activity.
2. **API & Business Health Dashboard:** RPS by endpoint, p50/p95/p99 latency, HTTP `4xx`/`5xx`/`429` rates, registrations/min, QR verifications/min, event check-ins/min, Cloud Run active instances & cold starts.
3. **Security & Fraud Dashboard:** Failed `/ops` logins, MFA failures, failed `/event` logins, Turnstile rejection rate, Cloud Armor WAF blocks, bulk CSV export triggers, `BVA-XXXXX` 404 enumeration spikes.
4. **FinOps / Cost Dashboard:** Daily GCP & Vercel burn rate vs monthly budget, GCS/CDN egress GB/day, Cloud SQL disk growth GB/week.

### Critical Alert Thresholds (Pager / Email / SMS / WhatsApp Webhook)
- **Sev-1 (Immediate Page):** `/api/health` fails 2 consecutive checks; HTTP 5xx > 2% for 2 min; Cloud SQL connections > 80%; Cloud SQL CPU > 85% for 5 min; Disk utilization > 80%; Failed automated backup.
- **Sev-2 (Urgent Slack/Email):** p95 API latency > 1,000 ms for 5 min; > 10 failed admin logins in 5 min; Any CSV export > 1,000 rows; Any `system_owner` role change; GCP monthly budget reaches 50% / 80% / 100%.
- **Log Retention:** Stream `bva_ops_audit_logs` & Cloud Run security logs to a locked GCP Cloud Logging sink (1–3 year retention) with strict PII redaction (zero raw mobile numbers, passwords, or session tokens in logs).
