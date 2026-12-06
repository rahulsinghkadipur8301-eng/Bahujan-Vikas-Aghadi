# 21 — Executive Presentation One-Page Summary (Leadership Briefing)

> **Independent Software Concept Notice:** Prepared independently for evaluation by Bahujan Vikas Aaghadi (BVA) leadership. Not an officially commissioned or live-approved BVA production system.

---

## What the BVA Digital Platform Is
A custom, BVA-owned civic and organizational software suite uniting **four integrated systems** for Vasai, Virar, Nalasopara, and Palghar — **~72% already built and verified locally** (`210` source files, `16` routes, `35` PostgreSQL tables, `69` API endpoints, `130/130` automated unit tests passing):

1. **Trilingual Public Civic Portal (`mr`/`hi`/`en`):** 14 public views featuring a persistent 3D Glass Whistle identity, 3 principal leaders, searchable **70 BVA Nagarsevaks**, **1 HQ + 17 Jansampark Offices** with Google Maps directions, **403 MLD MMRDA Surya Water** & 7 infrastructure showcases, Education/Kala-Krida, and a **63-destination Vasai–Virar Map**.
2. **Digital Membership & Instant CR80 Cards:** Paperless citizen registration with automatic EXIF/GPS photo stripping, smart Vasai–Virar ward auto-suggestion (`4` towns, `19` wards, `94` localities, `295` multilingual aliases), `scrypt` mobile privacy hashing, permanent `BVA-XXXXX` IDs, instant print-ready ISO CR80 (`85.60×53.98 mm`) PDF/PNG cards, and QR verification.
3. **7-Role Administrative CRM (`/ops`):** 15 internal screens across 7 staff roles (`28` server-side permissions), built-in TOTP MFA, masked citizen PII with audited reveal, immutable revision logs, 4-source zero-discrepancy referral attribution, duplicate queue, 10-category citizen helpdesk, privacy-protected (`<5`) analytics, and Marathi-safe multi-sheet `.xlsx`/CSV/PDF exports.
4. **Isolated Mobile Event QR Attendance (`/event/*`):** Separate mobile-first portal allowing authorized volunteers to create rallies/meetings, scan member QR cards with standard smartphones (iPhone Safari + Android Chrome), block duplicate check-ins atomically across multiple gates, and export live attendance reports — with zero exposure of master CRM records.

---

## Honest Status & What Phase 1 Completes (5–6 Weeks)
- **Ready Today:** Controlled live demonstration on local/staging environment using synthetic sample data.
- **Completed Before Public Go-Live (Included in Phase 1 ₹10L Scope):** Live Mumbai (`asia-south1`) Cloud Run + Vercel cutover, Cloud SQL upgrade & verified PITR backup restore drill, cryptographic QR anti-forgery signing, Cloudflare Turnstile + Redis rate limits, mandatory MFA on privileged roles, per-volunteer event scanner tokens, JS bundle (`4.29 MB -> <250 kB`) & `87 MB` media speed optimization, and physical iPhone/Android QA + Marathi/English staff training.

---

## Commercial Proposal Summary *(Excl. 18% GST & Direct Client Cloud Bills)*

| Option | Target Investment | Intended Scope & Scale |
|---|---:|---|
| **Package A — Essential Pilot** | **₹6,50,000** | Public portal + hardened membership/CR80 cards + wards/referrals + core admin (up to **5,000 invited members**). |
| **Package B — Complete Phase 1 (Recommended)** | **₹10,00,000** | All **8 modules** hardened, mobile-optimized, tested & handed over (**~50K members** initial; up to **1–2L** with GCS photo storage). *Milestones: 30% / 25% / 25% / 20%.* |
| **Package C — High-Scale Expansion (Phase 2)** | **₹4,50,000 – ₹6,00,000** | Separate future phase for **10L–35L members** & 50,000+ rallies (GCS offload, PgBouncer, Read Replica, Cloud Armor WAF, empirical 35L k6 load proofs). |
| **Monthly Managed AMC (Optional Reference)** | **₹45,000 / month** | Separate technical retainer (20 hrs/mo, monitoring, security patches, backup checks, `/ops` helpdesk, 2 events/mo standby). *Pilot tier ₹25K/mo available.* |
| **Direct Cloud Hosting (`asia-south1` Est.)** | **₹2.3K–₹16.5K/mo** (Pilot) -> **₹26K–₹49K/mo** (1L) -> **₹1.31L–₹2.44L/mo** (35L) | Paid directly by BVA on BVA's own GCP & Vercel billing accounts (zero vendor markup; after GCS photo offload). |

---

## Proposed Next Steps
1. **15-Minute Live Demo:** Walk through all 12 citizen, CRM, and mobile event QR journeys using synthetic sample data.
2. **Package Selection:** Confirm **Package B (Complete Phase 1 — ₹10,00,000)** or **Package A (Essential Pilot — ₹6,50,000)**.
3. **Kickoff Coordinator:** Nominate 1 BVA Coordinator for VVCMC ward verification, BVA-owned GCP/Vercel setup, and legal review of the Indian DPDP Act 2023 Privacy Notice.
