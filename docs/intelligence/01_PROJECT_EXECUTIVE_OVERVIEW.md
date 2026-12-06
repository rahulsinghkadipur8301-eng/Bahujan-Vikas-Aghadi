# 01 — BVA Digital Platform: Project Executive Overview

> **Independent Concept & Governance Notice:** This software platform and audit dossier represent an **independent digital software concept** prepared for potential evaluation by Bahujan Vikas Aaghadi (BVA) leadership. It is **not** an officially commissioned, endorsed, or live-approved BVA production system. All implementation statuses below are verified strictly from source code and local test runs as of December 2026.

---

## 1. What Has Been Built (Plain-Language Executive Summary)

The **Bahujan Vikas Aaghadi (BVA) Digital Portal** (`metadata.json`) is not a standard brochure website. It is a **custom, multi-portal full-stack civic and organizational platform** built around five integrated digital pillars serving Vasai, Virar, Nalasopara, and Palghar:

1. **Trilingual Public Civic Portal (Marathi, Hindi, English):** 14 public views covering BVA's history (1990–2026), three principal leaders (Hitendra Thakur, Kshitij Thakur, Rajesh Patil), 70 elected VVCMC Nagarsevaks, 1 Central HQ + 17 Jansampark Karyalay offices, 7 flagship development showcases (including the 403 MLD MMRDA Surya Regional Water Supply Scheme), Education & Kala-Krida Mahotsav, election records, media/video archives, and a 63-destination interactive Vasai–Virar tourism & heritage map — paired with a persistent 3D Glass Whistle interactive visual centerpiece.
2. **Digital Membership Registration & CR80 Identity Card System:** Self-service trilingual citizen registration with client/server photo sanitization (EXIF stripping), smart Vasai–Virar ward & locality auto-suggestion across 19 configured wards and 94 localities, 4-source referral attribution, cryptographic `BVA-XXXXX` membership ID generation, print-ready ISO ID-1 (`85.60 mm × 53.98 mm`) front/back digital membership cards (PDF & PNG), and instant QR verification.
3. **Administrative Operations Centre (`/ops`):** A dedicated, role-gated internal CRM featuring 7 staff roles across 28 fine-grained permissions, `scrypt` password hashing, RFC-6238 TOTP Multi-Factor Authentication (`AES-256-GCM` encrypted), 15 specialized management panels, masked personal data reveal auditing, immutable revision logs, duplicate review queues, support ticketing, and multi-format Excel (`.xlsx`), CSV, and PDF exports.
4. **Mobile Event & Rally QR Attendance Portal (`/event/*`):** A completely privilege-isolated, mobile-first portal allowing authorized event organizers to create rallies/meetings, scan member QR cards using rear smartphone cameras (`BarcodeDetector` + `jsQR` fallback for iPhone Safari and Android Chrome), prevent duplicate check-ins atomically in PostgreSQL, and export live attendance reports.
5. **Structured Relational Data Foundation:** A 35-table PostgreSQL database modeled with Drizzle ORM supporting atomic transactions, append-only audit logs, privacy-thresholded aggregate reporting (`<5` suppression), and a unified Google Cloud Run + Cloud SQL deployment topology behind Vercel edge hosting.

---

## 2. Repository Snapshot (Read-Only Verified Facts)

| Metric | Verified Value | Source Evidence |
|---|---|---|
| **Project Display Name** | Bahujan Vikas Aaghadi (BVA) — Digital Portal | `metadata.json` |
| **Package Identifier** | `react-example` *(template name; update before handover)* | `package.json` |
| **Frontend Framework** | React `19.0.1` + TypeScript `7.0.2` + Vite `8.3.0` + Tailwind CSS `4.3.3` | `package.json`, `vite.config.ts` |
| **Backend Framework** | Node.js `22.x` + Express `4.21.2` (`server.ts`) + Vercel Serverless Proxy (`api/index.ts`) | `package.json`, `server.ts`, `api/index.ts` |
| **Database & ORM** | PostgreSQL (Google Cloud SQL) via Drizzle ORM `0.45.4` & `pg` `8.23.1` (+ `better-sqlite3` local test fallback) | `src/db/schema.ts`, `src/db/index.ts` |
| **Main Application Routes** | **16 top-level routes** (`14` public routes + `/ops/*` Admin CRM with `15` tabs + `/event/*` Event Portal with `6` screens) | `src/utils/dossierRules.ts`, `src/App.tsx` |
| **Source File Count** | **210 TypeScript/TSX/CSS source files** (`208` in `src/`, `1` in `api/index.ts`, `1` root `server.ts`) + `2` embedded template assets in `src/` (`212` total files across `src/`, `api/`, `server.ts`) | Direct workspace inventory |
| **Database Tables** | **35 PostgreSQL tables** (`32` active `bva_*` operational tables + `3` legacy unused tables) | `src/db/schema.ts` |
| **Backend REST Endpoints** | **69 Express API endpoints** across 4 mounted route domains (`/api/health`, `/api/memberships`, `/api/ops`, `/api/event-portal`) | `server.ts`, `src/server/*Router.ts` |
| **Automated Unit Tests** | **130 / 130 passing** (`0` failed) across `24` `.test.ts` files (`node --import tsx --test`) | Local read-only verification run |
| **Static Media Assets** | **87 MB** in `public/` (`4` MP4 videos, `1` 3D GLB whistle model, `45+` verified/conceptual images) | `public/` directory |

---

## 3. Honest Implementation & Readiness Status

To ensure complete transparency with BVA decision-makers, every capability is categorized strictly using verified evidence:

| Platform Pillar | Current Status | Plain-Language Explanation |
|---|---|---|
| **Public Trilingual Website & Directories** | `IMPLEMENTED / LOCALLY VERIFIED` | All 14 routes, 70 Nagarsevaks, 17+1 Jansampark offices, 63 tourism destinations, and 3D whistle run locally; bundle/media optimization required before high public traffic. |
| **Membership Registration, Card & QR** | `IMPLEMENTED / LOCALLY VERIFIED` | Core flow, photo sanitization, CR80 card PDF/PNG, and QR lookup work locally (130 unit tests pass); cryptographic QR signing, bot protection (Turnstile), and GCS photo offloading are required before public campaign launch. |
| **Ward Directory & Referral Attribution** | `IMPLEMENTED / LOCALLY VERIFIED` | 19 wards, 94 localities, 295 aliases, 168 relations, and 4-source global referral code registry implemented and unit-tested. Official VVCMC ward boundary sign-off remains a client data dependency. |
| **Admin Operations CRM (`/ops`)** | `IMPLEMENTED / LOCALLY VERIFIED` | 7 roles, 28 permissions, 15 tabs, TOTP MFA, audit logs, and Excel/CSV/PDF exports implemented; mandatory MFA enforcement on all privileged accounts and fail-closed Secret Manager keys are required before production. |
| **Event QR Attendance Portal (`/event/*`)** | `IMPLEMENTED / LOCALLY VERIFIED` | Isolated auth, event lifecycle, `BarcodeDetector` + `jsQR` scanner, atomic duplicate prevention, and reports implemented; physical iPhone/Android field testing and per-volunteer credentials remain required. |
| **Unified Production Cloud Deployment** | `PARTIALLY IMPLEMENTED` / `BLOCKED` | Cloud Run `Dockerfile` and Vercel `/api/*` reverse proxy (`api/index.ts`) are coded and tested, **but** live Vercel-to-Cloud-Run cutover, Cloud SQL tier upgrade, PITR backup verification, and security hardening are **not yet live-verified**. |
| **35 Lakh (3.5M) Member High-Scale Capacity** | `PLANNED` (Phase 2) | Current micro Cloud SQL (`50` max connections, Base64 photos in PostgreSQL) is suitable for **pilot testing (<5,000 members)** only. Scaling to 10L–35L requires a dedicated Phase 2 cloud & database engineering upgrade. |

---

## 4. Commercial Summary at a Glance

| Commercial Item | Target Reference | Notes |
|---|---|---|
| **Package A — Essential Pilot** | **₹6,50,000** | Public portal + pilot membership/QR + core admin (up to 5,000 invited members). Excl. GST & hosting. |
| **Package B — Complete Phase 1 (Recommended)** | **₹10,00,000** | All 8 modules delivered, security-hardened, mobile-optimized, tested, and handed over. Excl. GST & hosting. |
| **Package C — High-Scale Expansion (Phase 2)** | **₹4,50,000 – ₹6,00,000** | Separate contract for 10L–35L capacity (GCS offload, PgBouncer, Read Replica, Cloud Armor WAF, k6 load proofs). |
| **Monthly Managed AMC (Reference)** | **₹45,000 / month** | Separate developer/SRE support retainer; strictly excludes variable Google Cloud & Vercel infrastructure bills. |
| **Cloud Hosting (Client-Paid Direct)** | **₹1,800 – ₹15,500/mo** (Pilot) up to **₹1,26,000 – ₹2,31,800/mo** (35L) | Estimated in `asia-south1` (Mumbai) after GCS photo migration. GST applicable extra on all commercial invoices. |

---

## 5. How to Use This 24-Report Intelligence Library

All 24 reports live in `/docs/intelligence/`:
- **Executive & Product Discovery (`01`–`04`)**: Overview, page-by-page inventory, master feature register, 3D/UX/mobile audit.
- **Core System Deep Dives (`05`–`09`)**: Membership & Cards, Wards & Referrals, Admin CRM, Event QR Attendance, Analytics & Exports.
- **Engineering, Architecture & Risk (`10`–`11`)**: Full technology inventory, 15 Mermaid architecture/data-flow diagrams, 35-table DB deep dive + ERD, security & launch-blocker register.
- **Commercial Valuation & Value (`12`–`16`)**: Feature-by-feature costing, reconciled ₹10,00,000 quotation & packages, AMC & cloud scenarios, business value analysis, Top 25 highlights.
- **Presentation & Handover Execution (`17`–`24`)**: 25-slide presentation blueprint, 15-minute live demo script, delivery roadmap & contract terms, consolidated master report, 1-page leadership brief, claims register, open questions, and screenshot checklist.
