# 19 — Phase 1 Delivery Roadmap, Acceptance Criteria & Commercial Contract Scope

> **Legal Advisory Flag:** All commercial, intellectual property, data ownership, warranty, and Indian DPDP Act 2023 compliance clauses outlined below are **structured commercial guidance** prepared for discussion. Sections marked **`[LEGAL REVIEW REQUIRED]`** must be reviewed and finalized by qualified Indian legal counsel prior to execution of any binding Master Services Agreement (MSA).

---

## 1. Realistic Engineering Effort & Dependency-Driven Roadmap (140 Remaining Phase 1 Hours)

Roughly **360 hours (72%)** of Phase 1 functionality already exists and passes **130/130** local unit tests. The remaining **140 hours (28%)** cover mandatory security hardening, cloud unification, mobile performance optimization, physical-device QA, and formal handover.

### Critical Client Dependencies (Must Be Cleared Before Week 1 Starts)
1. Provisioning/access to client-owned **Google Cloud (`asia-south1`)** billing project, **Vercel Pro** project, and custom domain DNS.
2. Production **Google Maps Platform API key** (referrer-restricted) and **Cloudflare Turnstile** site/secret keys.
3. Official sign-off from designated BVA Coordinator on the **19+ VVCMC Ward Directory** records and initial `system_owner` staff list.
4. Client legal sign-off on **Privacy Notice / Consent text** aligned with India's Digital Personal Data Protection (DPDP) Act, 2023.

### Dependency-Ordered Execution Plan (Estimated **5–6 Weeks** for 1–2 Full-Stack/DevOps Engineers)

| Stage | Target Window | Effort | Workstreams & Concrete Deliverables | Dependencies |
|---|---|---:|---|---|
| **Stage 1 — Cloud Unification & Critical Security** | Weeks 1–2 | 56 hrs | Deploy hardened pinned-`npm ci` Cloud Run container (`asia-south1`); cut over Vercel `/api/*` proxy (end split-brain); upgrade Cloud SQL (`2 vCPU / 8 GB`), verify PITR backups + Deletion Protection; clean up duplicate DB indexes & empty legacy tables; implement fail-closed Secret Manager keys; remove `@google/genai` & patch CVEs; add Helmet CSP/HSTS/Permissions headers & `/ops` CSRF checks; add Cloudflare Turnstile + Redis distributed rate limiting; enforce mandatory TOTP MFA on privileged roles. | GCP & Vercel access; Turnstile keys |
| **Stage 2 — Anti-Forgery QR, Event Tokens & CRM Fixes** | Weeks 2–3 | 27 hrs | Implement cryptographic QR signing (`v2:BVA-XXXXX:<sig>`) + signed photo/verify gating; upgrade `/event/*` from single shared login to revocable per-volunteer scanner tokens; add atomic `unique_attendance_count` counter; enforce unconditional `expectedRecordVersion` optimistic locking & fix edit photo transaction edge case. | Stage 1 secrets & Redis ready |
| **Stage 3 — Mobile Performance & Bundle Optimization** | Weeks 3–4 | 25 hrs | Route-level `React.lazy()` splitting (slash main JS from `4.29 MB` -> `< 250 kB`); convert multi-MB PNGs to WebP/AVIF; transcode & offload `public/videos/` (`40.7 MB`) to GCS + Cloud CDN; Draco-compress `bva_whistle.glb`; add root trilingual `<AppErrorBoundary>`; add DPDP Privacy Notice & Data Request UI pages. | GCS bucket + approved privacy copy |
| **Stage 4 — CI/CD, Real-Device QA & DR Drill** | Weeks 4–5 | 22 hrs | Configure GitHub Actions CI (`lint`, `typecheck`, `130+` tests, `audit`); execute real-device mobile QA matrix (`320px–430px` iPhone Safari & budget Android Chrome: registration, CR80 PDF/PNG downloads, PVC print test, live camera QR check-in, `/ops` tablet/mobile checks); execute & document **1 live staging Cloud SQL PITR restore drill**; close UAT defects. | Physical test devices + staging live |
| **Stage 5 — Training, Documentation & Formal Handover** | Week 6 | 10 hrs | Deliver Marathi & English Operator Manuals (`/ops` & `/event`), Cloud SRE Runbook, complete GitHub source transfer, conduct live remote/in-person training for core BVA office staff & coordinators, complete formal Acceptance Sign-Off. | Client staff availability |
| **TOTAL REMAINING PHASE 1** | **5–6 Weeks** | **140 hrs** | *(Plus 360 hrs already built = **500 hrs total -> ₹10,00,000**)* | |

---

## 2. Payment Milestones for Package B (**₹10,00,000** + 18% GST)

| Milestone | Trigger / Verifiable Deliverable | % | Amount (INR) |
|---|---|---:|---:|
| **M1 — Mobilization & Discovery Sign-Off** | Signed Statement of Work (SOW), GCP/Vercel account provisioning & ward/staff onboarding kickoff | 30% | **₹3,00,000** |
| **M2 — Cloud Cutover & Security Hardening Complete** | Live HTTPS Cloud Run + Vercel unified staging, signed QR tokens, Turnstile + Redis active, mandatory MFA verified, PITR backup restore drill documented | 25% | **₹2,50,000** |
| **M3 — Mobile Optimization, Event Tokens & UAT Sign-Off** | Main JS bundle `<250 kB`, media optimized/offloaded, per-volunteer event scanner verified on physical iPhone & Android, UAT checklist signed off | 25% | **₹2,50,000** |
| **M4 — Production Go-Live, Training & Handover** | Custom domain live, CI pipeline green, Marathi/English manuals & source repository transferred, staff training completed | 20% | **₹2,00,000** |
| **TOTAL PHASE 1 CONTRACT VALUE** | *(Excludes 18% GST & direct client cloud/hosting bills)* | **100%** | **₹10,00,000** |

---

## 3. Deliverable Acceptance Criteria (Pass/Fail Go-Live Gates)

1. **Automated Quality Gate:** `100%` pass rate on unit test suite (`130+` tests) and clean `npm run build` + `npm run lint` in GitHub Actions CI.
2. **Security Closure Gate:** Zero open Critical or High findings from Phase 1 risk register (`RISK-01` through `RISK-09`, `RISK-11`, `RISK-12` in Report `11`).
3. **End-to-End Functional Gate (Live Staging HTTPS):** Synthetic test passes cleanly from Public Registration -> EXIF-stripped photo -> CR80 PDF/PNG download -> Signed QR Verify -> `/ops` MFA login, masked PII reveal, audited edit & `.xlsx` export -> `/event` per-volunteer login, camera scan (Green then Amber duplicate), and attendance export.
4. **Performance & Mobile Gate:** Main JS initial chunk `< 250 kB` raw (`< 85 kB` gzip); zero horizontal overflow across `320px–430px` tested on physical iPhone Safari and Android Chrome.
5. **Disaster Recovery Gate:** Automated daily Cloud SQL backups + 7-day PITR + Deletion Protection verified active, plus 1 signed staging restore test log.

---

## 4. Essential Contract Scope & Commercial Terms

- **Scope-of-Work Boundaries:** Strictly limited to the 8 Phase 1 modules detailed in Reports `12` and `13`. High-scale 10L–35L upgrades (GCS photo migration for massive scale, PgBouncer, Read Replica, Cloud Armor WAF, 35L k6 load tests), SMS/WhatsApp integrations, native iOS/Android App Store binaries, and third-party VAPT audit fees are explicitly **out of Phase 1 scope** (available under Phase 2 or Change Request).
- **Source Code & Intellectual Property `[LEGAL REVIEW REQUIRED]`:** Upon receipt of 100% of Milestone 1–4 payments, full ownership of custom BVA application source code, UI components, and database schemas transfers exclusively to the Client.
- **Third-Party & Open-Source License Exceptions `[LEGAL REVIEW REQUIRED]`:** Open-source libraries (`React`, `Express`, `Drizzle ORM`, `Three.js`, `jsPDF`, `qrcode`, `jsQR`, `Tailwind CSS`, etc.) remain governed by their respective MIT/Apache-2.0/BSD licenses.
- **Data Ownership & Cloud Account Ownership `[LEGAL REVIEW REQUIRED]`:** All citizen membership data, attendance logs, and cloud infrastructure accounts (Google Cloud, Vercel, Domain, Google Maps) are registered directly in the Client's legal name. The developer accesses them strictly under revocable least-privilege IAM roles during delivery and AMC.
- **Security & Privacy Responsibilities `[LEGAL REVIEW REQUIRED]`:** Developer is responsible for application-level security fixes within Phase 1 scope; Client is responsible for staff credential hygiene, revoking departing staff accounts, engaging Indian legal counsel for **DPDP Act 2023** compliance (Data Fiduciary notices, consent governance, breach reporting SOP), and commissioning optional external CERT-In VAPT prior to mass public campaigns.
- **Post-Launch Warranty & AMC Transition:** **30 calendar days** complimentary bug-fix warranty after M4 Go-Live covering reproducible defects in delivered Phase 1 features (excludes third-party outages, client-modified code, or new features). Ongoing monitoring, patching, event standby, and support transition to optional **₹45,000/month Managed AMC** (Report `14`).
- **Change-Request (CR) Pricing:** Out-of-scope enhancements require written CR approval billed at **₹2,000/hour** (or agreed fixed milestone).
