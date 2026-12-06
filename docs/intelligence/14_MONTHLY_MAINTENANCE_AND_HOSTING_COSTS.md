# 14 — Monthly Maintenance (AMC) & Cloud Infrastructure Cost Model

> **Strict Financial Separation Rule:** Monthly developer/agency technical maintenance (**AMC**) and variable **Cloud / Third-Party Infrastructure Bills** MUST NEVER be bundled together. The client owns and pays Google Cloud, Vercel, Google Maps, and domain renewals directly on the client's billing account (with budget alerts configured), while paying the engineering partner a predictable monthly AMC retainer. **All AMC figures exclude 18% GST.**

---

## 1. Monthly Technical Maintenance & Managed Support Retainer (AMC)

### Initial Premium Managed-Support Reference: **₹45,000 / month** *(+ 18% GST)*

| AMC Component | Included Scope under ₹45,000/month Reference |
|---|---|
| **Uptime & Infrastructure Monitoring** | Automated health checks (`/healthz`, `/api/health`), Cloud Run error-rate monitoring, Cloud SQL CPU/connection/storage alerts, SSL certificate renewal oversight. |
| **Security Patching & Dependency Hygiene** | Monthly npm/Node.js security updates, OS container rebuilds, secret rotation coordination, and audit-log anomaly reviews. |
| **Backup Verification** | Weekly automated backup status verification + **1 quarterly staging restore verification** confirming backup integrity. |
| **Database Maintenance** | Index health review, expired session cleanup (`bva_staff_sessions`, `bva_event_organizer_sessions`, `bva_event_checkin_requests`), slow-query triage. |
| **Admin CRM & Staff Support** | Remote assistance for `/ops` operators (MFA resets, role guidance, export troubleshooting, ward directory adjustments). |
| **Event Readiness Support** | Pre-event checklist verification (up to **2 scheduled rallies/events per month** during business hours; standby monitoring for `/event/*` scanner uptime). |
| **Included Monthly Support Hours** | Up to **20 engineering/support hours per month** (unused hours do not roll over). |
| **Minor Content Update Allowance** | Up to **4 routine content updates/month** (e.g., adding verified news items, updating Jansampark office phone/address, adding video links). |
| **Bug-Fix Policy** | Unlimited remediation of verified regression defects introduced in Phase 1 deliverables within SLA targets. |
| **Monthly Executive Health Report** | 1-page monthly PDF summary covering uptime %, total new registrations, backup status, security patches applied, and cloud spend review. |

### Service Level Targets (SLAs) & Commercial Terms
- **P1 Critical Outage** (Site/Registration/Active Event Scanner completely down): **2-hour response**, active mitigation until restored (8 AM – 10 PM IST daily; 24×7 standby on pre-booked major rally days).
- **P2 High Severity** (Admin export error, partial feature failure): **6 business hours** response.
- **P3 Normal / Content Request:** **24–48 business hours** response.
- **Explicit AMC Exclusions:** New software modules, major UI redesigns, Phase 2 high-scale architecture rewrites, third-party VAPT penetration testing fees, direct cloud/SMS/Maps bills, and on-site physical rally staffing (available on prior booking).
- **Additional Development & Emergency Rates:**
  - Additional out-of-scope development / Change Requests: **₹2,000 / hour** (or fixed CR quote).
  - Unscheduled after-hours / weekend rally war-room standby (beyond 2 included events): **₹12,000 / event day**.
- **Annual Review & Scale-Tier Adjustment:** AMC pricing is reviewed annually (or upon crossing 2,00,000 stored members):
  - *Lean Pilot AMC Tier (< 25K members, optional budget option):* **₹25,000 / month** (10 hrs/mo, business-hours SLA).
  - *Standard Managed AMC (Reference — up to 2L members):* **₹45,000 / month** (20 hrs/mo, rally standby).
  - *Growth / High-Scale SRE AMC (5L–35L members, Phase 2):* **₹1,00,000 – ₹1,75,000 / month** (dedicated DBA/SRE oversight, monthly DR drills, pre-rally load testing).

---

## 2. Separated Monthly Cloud & Third-Party Infrastructure Scenarios

> **Transparency & Assumptions Notice:** Figures below are **engineering estimates** modeled on published Google Cloud (`asia-south1` Mumbai) and Vercel pricing (`$1 USD ≈ ₹84 INR`, cross-referenced from `/docs/audit/08_BVA_CLOUD_HOSTING_AND_COST_ANALYSIS.md`). Actual live GCP/Vercel invoices for the client account are **UNKNOWN** until provisioned. Scenarios at **1 lakh+ members assume member photos are migrated out of PostgreSQL into private Google Cloud Storage (`~150 KB` average smartphone JPEG)** and public videos/PNGs are compressed and served via Cloud CDN.

| Scale Scenario (Stored Members) | 1. Google Cloud SQL (`asia-south1`) | 2. Cloud Run + LB / Cloud Armor | 3. GCS Photos + Media Bandwidth/CDN | 4. Redis + Monitoring + Secret Mgr | 5. Vercel Hosting | 6. Domain / Maps / Turnstile | **Est. Monthly Infra (INR)** | **Est. Annual Infra (INR)** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Pilot (≤ 5,000 members)** | ₹1,500 – ₹10,000 *(Dev / 2vCPU Zonal)* | ₹500 – ₹2,100 | ₹100 – ₹450 | ₹0 – ₹1,250 | ₹0 – ₹1,700 *(Hobby/Pro)* | ₹200 – ₹1,000 | **₹2,300 – ₹16,500** | ₹27.6K – ₹1.98L |
| **1 Lakh (1,00,000)** | ₹17,600 – ₹31,900 *(2–4 vCPU, 8–16 GB HA)* | ₹2,950 – ₹6,300 | ₹850 – ₹2,100 | ₹2,100 – ₹4,200 | ₹1,700 *(Pro)* | ₹1,000 – ₹3,000 | **₹26,200 – ₹49,200** | ₹3.14L – ₹5.90L |
| **5 Lakh (5,00,000)** | ₹31,900 – ₹46,200 *(4 vCPU, 16 GB HA)* | ₹6,300 – ₹12,600 | ₹2,100 – ₹5,050 | ₹4,200 – ₹7,550 | ₹1,700 *(Pro)* | ₹2,000 – ₹5,000 | **₹48,200 – ₹78,100** | ₹5.78L – ₹9.37L |
| **10 Lakh (10,00,000)** | ₹54,600 – ₹79,800 *(8 vCPU, 32 GB HA)* | ₹11,750 – ₹23,500 | ₹4,200 – ₹10,100 | ₹5,900 – ₹10,100 | ₹1,700 *(Pro)* | ₹3,000 – ₹8,000 | **₹81,150 – ₹1,33,200** | ₹9.74L – ₹15.98L |
| **35 Lakh (35,00,000) Baseline** | ₹88,200 – ₹1,55,400 *(8–16 vCPU HA + Read Replica)* | ₹18,500 – ₹37,800 | ₹10,100 – ₹21,850 | ₹7,550 – ₹15,100 | ₹1,700 *(Pro)* | ₹5,000 – ₹12,000 | **₹1,31,050 – ₹2,43,850** | **₹15.73L – ₹29.26L** |
| **35 Lakh Campaign Spike Month** | ₹1,34,400 – ₹2,10,000 | ₹50,400 – ₹1,17,600 | ₹29,400 – ₹71,400 | ₹15,100 – ₹29,400 | ₹4,200 – ₹16,800 | ₹10,000 – ₹25,000 | **₹2,43,500 – ₹4,70,200** | *(per spike month)* |

### 7. Optional One-Time Third-Party Security Testing (Client-Paid Direct)
- **External CERT-In Empaneled VAPT (Web + API Penetration Test):** Estimated **₹1,20,000 – ₹3,00,000** one-time (recommended before opening a mass public enrollment campaign above 50,000 citizens).

---

## 3. Critical Infrastructure Cost Traps to Prevent Early
1. **Base64 Photos in Cloud SQL:** Keeping 35L member photos inside PostgreSQL instead of GCS adds **₹75,000–₹2,00,000/month** in wasted SSD, HA replication, and backup costs (10×–50× cost penalty).
2. **87 MB Unoptimized Static Media on Vercel:** Leaving 40.7 MB of MP4 videos + multi-MB PNGs on Vercel triggers `$0.15/GB` bandwidth overages beyond Vercel Pro's 1 TB cap during viral traffic spikes. Compressing images and offloading videos to GCS + Cloud CDN prevents surprise egress bills.
3. **Region Alignment:** Keep Cloud Run, Cloud SQL, GCS, and Memorystore Redis strictly inside **`asia-south1` (Mumbai)** for lowest Vasai–Virar latency, Indian data residency, and zero cross-region egress fees.
4. **Budget Alerts:** Configure GCP Billing Alerts at 50%, 80%, and 100% of monthly target spend on Day 1.
