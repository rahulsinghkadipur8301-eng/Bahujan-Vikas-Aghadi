# 12 — Complete Feature-by-Feature Commercial Costing (Reconciled to ₹10,00,000)

> **Pricing Methodology & Market Benchmark Transparency:**
> - **Sourced Indian Market Benchmarks (Web-Verified, December 2026):** Public Indian agency rate benchmarks report Junior full-stack developers at **₹800–₹1,800/hr**, Mid-level at **₹1,500–₹3,000/hr**, Senior engineers/architects at **₹2,500–₹5,000+/hr**, and blended agency team rates of **₹1,200–₹3,800/hr**; medium-complexity custom multi-role web applications typically range **₹3,00,000–₹12,00,000+** and complex enterprise platforms **₹15,00,000–₹50,00,000+** (sources: `teaminindia.com`, `softwarecrafting.in`, `codingclave.com`, `psdigitise.com`, `solohourly.com`, `accelfied.com`).
> - **Project Rate Assumptions (Clearly Labeled):**
>   - **LOW Scenario:** `₹1,500 / hour` blended (lean small-team rate) -> **₹7,50,000**
>   - **BASE Scenario (Target Phase 1 Proposal):** `₹2,000 / hour` blended (mid-to-senior full-stack & security engineering) -> **₹10,00,000** (`500.0` total hours)
>   - **HIGH Scenario:** `₹2,800 / hour` blended (established Mumbai/Pune full-service agency rate) -> **₹14,00,000**
> - **Zero Double-Counting Rule:** Shared database schema, cloud deployment, security hardening, and final QA hours live exclusively inside Modules 7 and 8 rather than being inflated across feature modules.
> - **Tax & Hosting Rule:** All figures **exclude GST (18% applicable extra)** and **exclude variable cloud/hosting bills** (Google Cloud, Vercel, Google Maps, domain).

---

## Module 1 — Public Website, 3D UI & Multilingual Experience (**₹1,45,000** | `72.5 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M1.1 | Brand design system, typography, Navbar, Scroll-Spy, exact Sub-Page Back Bar, Mobile Bottom Nav & Footer | Medium | Built (`11.5h`) + Mobile polish (`1.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M1.2 | Persistent 3D Glass Whistle (`BVA3DBackground`), `Whistle3DCanvas`, GLB materials, scroll camera & low-power fallback | High | Built (`13.0h`) + Draco/lazy hook (`2.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M1.3 | Cinematic Hero, Motion/GSAP scroll choreography, Lenis desktop smoothing & `KshitijPodium3DShowcase` | Medium–High | Built (`9.0h`) + Tuning (`1.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M1.4 | Trilingual architecture (`mr`/`en`/`hi`) across 14 public views, `localStorage` persistence & Devanagari sizing | Medium–High | Built (`11.5h`) + Copy audit (`1.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M1.5 | 14 Public Views & Directories (About/Timeline, 3 Leaders, 70 Nagarsevaks, 17+1 Jansampark Offices, 7 Dev Projects + Surya 403 MLD, Work/Kala-Krida, Vision, Elections, News/Media/Pubs, 63-Destination Vasai–Virar Map) | High | Built (`16.5h`) + Maps key config (`1.0h`) | 17.5 | ₹35,000 | ₹26,250 | ₹49,000 |
| M1.6 | Official Video Gallery (`6` items), autoplay loop card, `robots.txt` / `sitemap.xml` & SEO meta sync | Low–Medium | Built (`4.0h`) + Legal/meta links (`1.0h`) | 5.0 | ₹10,000 | ₹7,500 | ₹14,000 |
| **SUBTOTAL** | **Module 1 Reconciled Total** | | | **72.5** | **₹1,45,000** | **₹1,08,750** | **₹2,03,000** |

---

## Module 2 — Membership Registration, ID Cards & QR Verification (**₹1,65,000** | `82.5 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M2.1 | Public trilingual registration UI, dynamic field validation (`membershipRules.ts`) & consent capture | Medium–High | Built (`11.5h`) + Privacy notice link (`1.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M2.2 | Photo upload UX, client compression & server magic-byte/EXIF/XMP/PNG sanitizer (`photoSanitizer.ts`) | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M2.3 | Atomic 5-table PostgreSQL commit, idempotency keys, duplicate-queue detection & CSPRNG member ID engine | Very High | Built (`13.0h`) + ID/collision hardening (`2.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M2.4 | Member recovery / personal card unlock (`scrypt` mobile hash + 30-min HMAC `bva_pat_*` token + optional Firebase link) | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M2.5 | ISO/IEC 7810 ID-1 (CR80 `85.60×53.98 mm`) front/back card preview, print-ready `jsPDF` PDF & PNG download | High | Built (`13.0h`) + Safari/print tuning (`2.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M2.6 | QR generation, public lookup, live camera QR verification scanner (`BvaQrScannerPanel`) & **Phase 1 Signed-QR Anti-Forgery Upgrade** | Very High | Built (`6.5h`) + Signed QR/token gate (`6.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M2.7 | Card issuance ledger (`bva_card_issuances`), reissue/revocation hooks & unit test suite | Medium | Built (`7.5h`) | 7.5 | ₹15,000 | ₹11,250 | ₹21,000 |
| **SUBTOTAL** | **Module 2 Reconciled Total** | | | **82.5** | **₹1,65,000** | **₹1,23,750** | **₹2,31,000** |

---

## Module 3 — Ward Directory, Localities & Referral Administration (**₹80,000** | `40.0 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M3.1 | 6-table normalized Vasai–Virar geo hierarchy & seed engine (1 jurisdiction, 4 towns, 19 wards, 94 localities, 295 aliases, 168 relations) | Medium–High | Built (`9.0h`) + Client ward review (`1.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M3.2 | Multilingual automatic ward suggestion engine (`POST /suggest-wards`, PIN + Devanagari aliases + boundary warnings) | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M3.3 | Global `bva_referral_codes` anti-collision registry & 4-source single-attribution model (Direct, Member, Rep, Named Owner) | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M3.4 | Representative & named referral lifecycle (suspend/replace/correct), admin ward corrections & reconciliation invariants | Medium–High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| **SUBTOTAL** | **Module 3 Reconciled Total** | | | **40.0** | **₹80,000** | **₹60,000** | **₹1,12,000** |

---

## Module 4 — Administrative Operations CRM (`/ops`) (**₹1,80,000** | `90.0 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M4.1 | Staff auth (`scrypt`), `HttpOnly` SHA-256 sessions, RFC-6238 TOTP MFA (`AES-256-GCM`), owner bootstrap & **mandatory MFA enforcement** | Very High | Built (`12.0h`) + Mandatory MFA gate (`3.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M4.2 | 7-role RBAC hierarchy, 28 fine-grained permissions (`opsRbac.ts`) & server-side route authorization guards | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M4.3 | Master Member Registry (`POST /members/query`), multi-facet Filter Builder & Saved Filter Views | High | Built (`14.0h`) + Mobile table cards (`1.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M4.4 | Member Profile Drawer, default PII masking, audited PII reveal, member editing, card regeneration & immutable revision history | High | Built (`13.0h`) + Version-lock & photo-tx fix (`2.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M4.5 | Suspected Duplicate Review Queue (`bva_duplicate_cases`) & 10-category Support Ticketing Desk (`bva_support_cases`) | Medium–High | Built (`12.5h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M4.6 | Staff account CRUD, remote session revocation, Ward/Rep/Referral admin panels & live Ops Health monitor | Medium–High | Built (`12.5h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M4.7 | Append-only `bva_ops_audit_logs`, `/ops` CSRF origin protection & operational governance hardening | Medium–High | Built (`8.0h`) + CSRF/export caps (`2.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| **SUBTOTAL** | **Module 4 Reconciled Total** | | | **90.0** | **₹1,80,000** | **₹1,35,000** | **₹2,52,000** |

---

## Module 5 — Event QR Attendance System (`/event/*` & `/ops` Events) (**₹1,15,000** | `57.5 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M5.1 | Privilege-isolated organizer auth (`/event/login`, cookies, CSRF) & **Phase 1 per-volunteer scanner token upgrade** | High | Built (`6.0h`) + Per-volunteer tokens (`4.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M5.2 | Event creation, scheduling, venue/ward metadata, open/close lifecycle & dual `/event` + `/ops` dashboard | Medium | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M5.3 | Mobile rear-camera QR scanner (`BarcodeDetector` + `jsQR`, iOS `playsInline`, track cleanup, photo fallback, manual lookup) | Very High | Built (`13.0h`) + Device camera tuning (`2.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M5.4 | Atomic duplicate check-in engine (`ON CONFLICT DO NOTHING`), `clientRequestId` idempotency, multi-scanner support & atomic counter fix | Very High | Built (`10.5h`) + Counter optimization (`2.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M5.5 | Live attendance dashboard, scan audit events, admin attendance corrections (`bva_attendance_corrections`) & exports | Medium | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| **SUBTOTAL** | **Module 5 Reconciled Total** | | | **57.5** | **₹1,15,000** | **₹86,250** | **₹1,61,000** |

---

## Module 6 — Analytics, Reports & Exports (**₹65,000** | `32.5 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M6.1 | Executive KPI overview, registration trend analytics (`GET /analytics/registrations`) & ward aggregate rollups | Medium | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M6.2 | Privacy-protected aggregate demographic reporting (`<5` small-locality suppression in `opsRbac.ts`) | Medium–High | Built (`7.5h`) | 7.5 | ₹15,000 | ₹11,250 | ₹21,000 |
| M6.3 | Zero-dependency export engine (`exportGenerator.ts`: multi-sheet OOXML `.xlsx`, UTF-8 BOM CSV with CWE-1236 formula defense, Summary PDF) | High | Built (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M6.4 | QR verification ledger (`GET /qr/verifications`) & mandatory `bva_export_audit_logs` governance trail | Medium | Built (`5.0h`) | 5.0 | ₹10,000 | ₹7,500 | ₹14,000 |
| **SUBTOTAL** | **Module 6 Reconciled Total** | | | **32.5** | **₹65,000** | **₹48,750** | **₹91,000** |

---

## Module 7 — Cloud Deployment, Database Integration & Security (**₹1,40,000** | `70.0 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M7.1 | 35-table Drizzle PostgreSQL schema, Cloud SQL Unix socket pooler (`src/db/index.ts`) & **Phase 1 duplicate-index / FK / legacy table cleanup** | High | Built (`7.5h`) + Cleanup (`5.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M7.2 | Cloud Run `Dockerfile` (pinned `npm ci` + compiled JS), Vercel `/api/*` SSRF-guarded proxy & **live split-brain cutover** | High | Built (`6.5h`) + Live cutover (`6.0h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M7.3 | **Critical Security Hardening:** Fail-closed Secret Manager keys, Helmet CSP/HSTS/Permissions headers, CVE patching (`@google/genai` removal) | High | Remaining (`17.5h`) | 17.5 | ₹35,000 | ₹26,250 | ₹49,000 |
| M7.4 | **Abuse & Photo Protection:** Cloudflare Turnstile CAPTCHA, Redis distributed rate limiting & signed photo access gating | High | Remaining (`15.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M7.5 | Cloud SQL tier sizing (`2 vCPU / 8 GB`), automated backups + PITR + Deletion Protection, Cloud Monitoring alerts & 1 staging DR restore drill | High | Remaining (`12.5h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| **SUBTOTAL** | **Module 7 Reconciled Total** | | | **70.0** | **₹1,40,000** | **₹1,05,000** | **₹1,96,000** |

---

## Module 8 — Mobile QA, Testing, Documentation & Handover (**₹1,10,000** | `55.0 hrs`)

| Code | Feature Breakdown | Complexity | Built vs. Remaining | Base Hrs | Base Cost (₹) | Low (₹) | High (₹) |
|---|---|---|---|---:|---:|---:|---:|
| M8.1 | 130 automated unit tests across 24 test files + GitHub Actions CI pipeline (lint, typecheck, test, security audit) | Medium | Built (`6.0h`) + CI setup (`4.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| M8.2 | **Performance Optimization:** Route-level JS code-splitting (`4.29 MB` -> `<250 kB`), 87 MB media WebP/CDN optimization & root `ErrorBoundary` | High | Remaining (`15.0h`) | 15.0 | ₹30,000 | ₹22,500 | ₹42,000 |
| M8.3 | Physical smartphone QA matrix (320px–430px iPhone Safari & budget Android Chrome: forms, card PDF/PNG, QR camera, `/ops` responsive checks) | Medium–High | Remaining (`12.5h`) | 12.5 | ₹25,000 | ₹18,750 | ₹35,000 |
| M8.4 | End-to-end UAT staging walkthrough, DPDP Privacy Notice UI integration & defect remediation buffer | Medium | Remaining (`7.5h`) | 7.5 | ₹15,000 | ₹11,250 | ₹21,000 |
| M8.5 | Operator Manuals (English/Marathi), Cloud Runbook, Staff & Volunteer Training Session & Formal Handover | Medium | Remaining (`10.0h`) | 10.0 | ₹20,000 | ₹15,000 | ₹28,000 |
| **SUBTOTAL** | **Module 8 Reconciled Total** | | | **55.0** | **₹1,10,000** | **₹82,500** | **₹1,54,000** |

---

## Grand Reconciliation Summary Table

| # | Module | Base Hours | Built Hrs (Est.) | Remaining Hardening/QA Hrs | LOW (₹1,500/hr) | **BASE / PHASE 1 TARGET (₹2,000/hr)** | HIGH (₹2,800/hr) |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Public Website, 3D UI & Multilingual Experience | 72.5 | 65.5 | 7.0 | ₹1,08,750 | **₹1,45,000** | ₹2,03,000 |
| 2 | Membership Registration, ID Cards & QR Verification | 82.5 | 71.5 | 11.0 | ₹1,23,750 | **₹1,65,000** | ₹2,31,000 |
| 3 | Ward Directory, Localities & Referral Administration | 40.0 | 39.0 | 1.0 | ₹60,000 | **₹80,000** | ₹1,12,000 |
| 4 | Administrative Operations CRM (`/ops`) | 90.0 | 82.0 | 8.0 | ₹1,35,000 | **₹1,80,000** | ₹2,52,000 |
| 5 | Event QR Attendance System (`/event/*`) | 57.5 | 49.5 | 8.0 | ₹86,250 | **₹1,15,000** | ₹1,61,000 |
| 6 | Analytics, Reports & Exports | 32.5 | 32.5 | 0.0 | ₹48,750 | **₹65,000** | ₹91,000 |
| 7 | Cloud Deployment, Database Integration & Security | 70.0 | 14.0 | 56.0 | ₹1,05,000 | **₹1,40,000** | ₹1,96,000 |
| 8 | Mobile QA, Testing, Documentation & Handover | 55.0 | 6.0 | 49.0 | ₹82,500 | **₹1,10,000** | ₹1,54,000 |
| **TOTAL** | **PHASE 1 COMPLETE PLATFORM** | **500.0** | **360.0 (72%)** | **140.0 (28%)** | **₹7,50,000** | **₹10,00,000** | **₹14,00,000** |

> **Arithmetic Verification:** `1,45,000 + 1,65,000 + 80,000 + 1,80,000 + 1,15,000 + 65,000 + 1,40,000 + 1,10,000 = ₹10,00,000` (exact). `72.5 + 82.5 + 40.0 + 90.0 + 57.5 + 32.5 + 70.0 + 55.0 = 500.0 hours` (exact).
