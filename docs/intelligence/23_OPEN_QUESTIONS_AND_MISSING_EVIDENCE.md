# 23 — Open Questions & Missing Evidence Register

> **Transparency Purpose:** This register documents every technical, infrastructure, operational, legal, and commercial detail that **could not be directly verified** in read-only sandbox mode and must be answered before final Phase 1 production launch.

---

## 1. Live Cloud Infrastructure & Deployment Unknowns

| # | Unknown / Unverified Item | Why It Could Not Be Verified | Required Action Before Go-Live |
|---|---|---|---|
| **OQ-01** | **Google Cloud SQL Machine Tier, HA Mode, Disk Size, Automated Backups, PITR Retention & Deletion Protection** | GCP Console / `gcloud sql instances describe` is inaccessible from read-only local workspace. | Client/DevOps inspects GCP Cloud SQL console, enables `2 vCPU / 8 GB` (Phase 1), automated daily backups, 7-day PITR, and Deletion Protection. |
| **OQ-02** | **Actual Current GCP & Vercel Monthly Billing** | Billing consoles are private to the account holder. | Verify current spend and configure 50% / 80% / 100% monthly GCP budget alerts on Day 1. |
| **OQ-03** | **Exact Status of Legacy Neon Database vs. Original Cloud SQL Split-Brain** | Live Vercel environment variables (`CLOUD_RUN_API_URL`) could not be inspected directly. | Confirm whether any real member records were written to Neon; if any exist, plan verified merge/decommission before cutting Vercel over to Cloud Run. |
| **OQ-04** | **GCP IAM, VPC Networking & Secret Manager Configuration** | Cloud IAM policies are outside the git repository. | Audit least-privilege Cloud Run service account IAM and store all secrets strictly in Google Secret Manager. |
| **OQ-05** | **Custom Domain Name & DNS Registrar Access** | Current default origin in code is `bahujan-vikas-aghadi.vercel.app`. | Confirm final official production domain (e.g., `bva.org.in` or equivalent) and DNS ownership before launch. |

---

## 2. Unexecuted Testing & Verification Gaps

| # | Testing Gap | Current Status | Resolution Plan |
|---|---|---|---|
| **OQ-06** | **Physical Smartphone QA (iOS Safari 17/18 & Budget Android Chrome on 4G)** | `NOT TESTED` — zero real-phone measurements for CR80 PDF/PNG downloads, WebGL FPS/thermal stability, `320px–430px` spacing, or rally camera QR scanning. | Scheduled explicitly in Phase 1 Module 8 (`12.5 hrs` real-device QA matrix). |
| **OQ-07** | **Physical PVC Card Printer Alignment (`300 DPI`, `85.60×53.98 mm`)** | `NOT TESTED` — mm dimensions verified by unit test (`cardDimensions.test.ts`), not printed on physical PVC stock yet. | Print 2 synthetic sample cards on a standard CR80 PVC printer during UAT to verify bleed/margin alignment. |
| **OQ-08** | **Staging Load & Concurrency Proof (`k6`)** | `NOT TESTED` — no live concurrency numbers measured under multi-scanner rallies or campaign spikes. | Phase 1 smoke load verification (up to pilot/moderate traffic); full 35-lakh synthetic staging k6 suite scoped in Phase 2. |
| **OQ-09** | **External Penetration Testing (CERT-In VAPT)** | `NOT TESTED` — static code audit only. | Recommended client-funded external VAPT (`₹1.2L–₹3.0L`) before opening mass public enrollment above 50,000 citizens. |
| **OQ-10** | **Live Disaster Recovery (PITR) Restore Drill** | `NOT TESTED` — runbook exists (`scripts/sre/dr-pitr-runbook.sh`) but never executed against live Cloud SQL. | Mandatory Milestone 2 acceptance gate in Phase 1 (`Module 7`). |

---

## 3. Client Governance, Content & Legal Decisions Needed

| # | Decision Required From BVA Leadership | Impact on Scope / Timeline |
|---|---|---|
| **OQ-11** | **Official VVCMC Ward Taxonomy Confirmation** | Currently `19` operational ward profiles (`VVCMC-W01`..`W19`) & `94` localities are code-configured. Should Phase 1 retain these 19 clusters or expand 1:1 to all 29 VVCMC prabhags / 115 seats? |
| **OQ-12** | **Indian DPDP Act 2023 Legal Counsel Sign-Off** | Legal counsel must approve the citizen Privacy Notice, consent text, retention period, data-erasure procedure, and Grievance Officer details prior to public enrollment. |
| **OQ-13** | **Official Approval of Historical & Conceptual Imagery** | Conceptual illustrations (`public/images/conceptual/*`) are honestly labeled; leadership should supply archival photos if they wish to replace any conceptual visuals. |
| **OQ-14** | **Production Google Maps API Key & Billing** | Required to remove demo-key quota warnings on `/explore-vasai-virar` (`DiscoverVasaiVirarExplorer.tsx`). |
| **OQ-15** | **Preferred Entry Commercial Package & Target Launch Date** | Decide between **Package A (Essential Pilot — ₹6,50,000)** vs. **Package B (Complete Phase 1 — ₹10,00,000)** and confirm desired AMC tier (`₹25K` Pilot vs. `₹45K` Managed Standard). |
| **OQ-16** | **Event Portal Multilingual Preference & Server PDF Devanagari Requirement** | Confirm whether rally gate volunteers need Marathi/Hindi labels inside `/event/*`, and whether server-side Summary PDFs require embedded Devanagari fonts (currently `.xlsx` and `.csv` preserve Marathi/Hindi flawlessly, while server PDF is ASCII-only). |
