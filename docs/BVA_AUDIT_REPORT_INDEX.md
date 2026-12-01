# Bahujan Vikas Aaghadi (BVA) Website — Master Technical, Visual, Operational & Architectural Audit Index

**Audit Type:** Read-Only Full-Stack Technical, Visual, Operational, Performance, Security, Infrastructure & Technology Decision Audit  
**Audit Date:** 2026-11-30  
**Scope:** Complete BVA Digital Platform — Public Website, Digital Membership System 5.0, Referral Attribution Engine, Membership Card & Front-QR System, BVA Membership Operations Centre (`/ops`), Backend API, Cloud SQL PostgreSQL Database, 3D/Animation Stack, Cloud Infrastructure, Capacity & Cost Modeling, and Technology Decision Review.  
**Repository Mutation Status:** **0 application files modified, 0 database rows modified** (strictly read-only inspection + documentation generation).

---

## Evidence Classification Legend

Every technical statement across all audit documents is explicitly tagged with its verification standard:

| Tag | Meaning |
|---|---|
| **`[VERIFIED IN CODE]`** | Directly confirmed by reading source code, configuration files, or static analysis of the repository. |
| **`[VERIFIED IN DATABASE]`** | Directly confirmed via read-only `pg_stat_user_tables` / `SHOW` / metadata queries against the live Cloud SQL PostgreSQL 18.6 instance. |
| **`[VERIFIED IN DEPLOYMENT]`** | Directly confirmed via built production artifacts (`dist/assets/`) or live container runtime inspection. |
| **`[MEASURED]`** | Directly measured in real execution (Playwright headless Chromium inspection of `http://localhost:3000`, Vite production build asset sizes, or documented SRE test/benchmark runs). |
| **`[DOCUMENTED ONLY]`** | Stated in existing repository documentation (e.g., `docs/BVA_5_0_SRE_ASSESSMENT_REPORT.md`, `README.md`, comments) without independent external GCP Console telemetry. |
| **`[INFERRED]`** | Principal-engineer calculation or projection derived from verified code, DB settings, and industry benchmarks. |
| **`[UNKNOWN]`** | External cloud/DNS/billing/IAM setting not accessible from this workspace (explicitly reported rather than invented). |

---

## Audit Document Suite

| # | Document | Primary Coverage | Link |
|---|---|---|---|
| **1** | **Complete Website Master Audit (Chapters 1–30)** | Full 30-chapter executive & deep technical audit: purpose, design system, 3D/animations, tech stack, repository map, frontend/backend/DB architecture, membership & referral systems, Operations Centre, security/privacy, SEO/accessibility, reliability, risk register (P0–P3), and prioritized roadmap. | [`BVA_COMPLETE_WEBSITE_MASTER_AUDIT.md`](./BVA_COMPLETE_WEBSITE_MASTER_AUDIT.md) |
| **2** | **Technology & Architecture Map (with 11 Mermaid Diagrams)** | Exhaustive installed dependency matrix (including unused/dead packages), complete directory & file map (`71,740` lines), all **45 REST API endpoints** (10 public membership + 35 Operations Centre), all **22 PostgreSQL tables**, and **11 Mermaid architecture diagrams**. | [`BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md`](./BVA_TECHNOLOGY_AND_ARCHITECTURE_MAP.md) |
| **3** | **Visual, UX & Animation Engineering Report** | Brand palette (exact hex codes), Devanagari/Latin typography, real Playwright Chromium inspection across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`), WCAG accessibility findings, and complete WebGL/Three.js/R3F/GSAP/Lenis/Motion/CSS animation audit. | [`BVA_VISUAL_UX_AND_ANIMATION_REPORT.md`](./BVA_VISUAL_UX_AND_ANIMATION_REPORT.md) |
| **4** | **Traffic Capacity, Performance, Cost & Infrastructure Report** | Cloud Run / Cloud SQL / Storage / DNS / CDN / SSL topology, honest **Verified vs Estimated vs Unverified** traffic capacity matrix (`100` to `10,000` concurrent users), SQLite vs local HTTP vs Cloud SQL benchmark separation, `6.6 MB` bundle & `87 MB` media audit, monthly cost scenarios (`Low` through `1M` members), and `500k–5M` scaling roadmap. | [`BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md`](./BVA_TRAFFIC_CAPACITY_AND_INFRASTRUCTURE_REPORT.md) |
| **5** | **Operations, Membership, Referral & Content Guide** | 20-step membership registration flow, strict Crockford Base32 code formats (`BVA-XXXXX`, `BVA-XXX`, `BVA-XXXX`), 4-source referral attribution engine, CR80 card & front-QR technical specification, module-by-module Operations Centre audit across 7 RBAC roles, User Journey Maps (A–G), and non-technical vs developer content update boundaries. | [`BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md`](./BVA_OPERATIONS_AND_MEMBERSHIP_REPORT.md) |
| **6** | **Advanced Technology Decision Audit (Sections 31–41)** | Principal-engineer "Why This Technology and Not Another?" review: 12-question assessment per major technology (marking `"Original selection rationale unknown"` where undocumented), Frontend/3D/Backend/DB/Cloud/Security deep dives, 10,000-simultaneous-user bottleneck analysis, Architecture Tradeoff Matrix (1–10 ratings), 20 Failure & Bottleneck Scenarios, 20 Senior Review Questions, and Final Technology Verdict Scorecard. | [`BVA_ARCHITECTURE_DECISIONS_AND_TECHNOLOGY_JUSTIFICATION.md`](./BVA_ARCHITECTURE_DECISIONS_AND_TECHNOLOGY_JUSTIFICATION.md) |
| **7** | **AI Complete Context Handoff (Sections A–M)** | Self-contained, structured knowledge transfer document enabling another AI engineer or new team member to understand the entire BVA platform, constraints, invariants, known risks, and source references without re-scanning the repository. | [`BVA_AI_COMPLETE_CONTEXT_HANDOFF.md`](./BVA_AI_COMPLETE_CONTEXT_HANDOFF.md) |
| **8** | **Existing SRE & Load-Testing Assessment (Reference)** | Prior SRE hardening, unit/concurrency test suite (`102/102` tests), 500,000-row synthetic SQLite benchmark, and live Cloud SQL index deployment report. | [`BVA_5_0_SRE_ASSESSMENT_REPORT.md`](./BVA_5_0_SRE_ASSESSMENT_REPORT.md) |

---

## Executive Snapshot — Top 5 Verified Findings

1. **Monolithic Unsplit Production Bundle (`6.6 MB` single JS file) & Uncompressed Media (`87 MB` in `public/`) `[MEASURED]` `[VERIFIED IN DEPLOYMENT]`**: Zero `React.lazy()` route splitting and zero Vite `manualChunks` force every mobile visitor on 4G to download Three.js, React Three Fiber, GSAP, Motion, Lenis, jsPDF, jsQR, Google Maps, and the entire `4,984`-line Operations Centre before interactive render.
2. **Cloud SQL Connection Saturation Risk (`max_connections = 50` vs `PG_POOL_MAX = 20`) `[VERIFIED IN DATABASE]` `[VERIFIED IN CODE]`**: Live PostgreSQL 18.6 currently allows only `50` total connections (`shared_buffers = 128MB`). At `PG_POOL_MAX = 20` per Node container, scaling beyond **2 Cloud Run instances** can exhaust PostgreSQL connection slots (`FATAL: sorry, too many clients already`) unless PgBouncer/Cloud SQL tier scaling and smaller per-instance pools are provisioned.
3. **In-Memory Rate Limiting & Ephemeral Container State `[VERIFIED IN CODE]`**: `SlidingWindowRateLimiter` in `src/server/membershipSecurity.ts` stores counters in process RAM (`Map`), meaning multi-instance Cloud Run deployments do not share rate-limit budgets across instances and lose state on cold starts.
4. **Strong Cryptographic & Relational Integrity Core `[VERIFIED IN CODE]` `[VERIFIED IN DATABASE]`**: Membership issuance, unique Crockford Base32 code allocation (`BVA-XXXXX`), 4-source referral attribution, AES-256-GCM encrypted mobile/DOB/address storage, async `scrypt` hashing, photo EXIF stripping via `pngjs`/raw re-encoding, and 7-role RBAC + TOTP MFA in `/ops` are rigorously architected and backed by 22 PostgreSQL tables and 102 automated tests.
5. **High-End Visual Polish With Zero Layout Overflow — Minor Contrast & Overlap Tradeoffs `[MEASURED]`**: Live Chromium verification across `1440×900`, `768×1024`, and `390×844` confirmed **0 console errors**, **0 warnings**, **0 horizontal overflow**, and **0 missing `alt` attributes across 56 images**, while identifying 4 overlapping animation engines (`Three.js`/`R3F`, `GSAP/ScrollTrigger`, `Lenis`, `Motion`), unused npm packages (`@google/genai`, `@react-three/drei`), and slight background-whistle text contrast overlap on mobile/tablet hero captions.
