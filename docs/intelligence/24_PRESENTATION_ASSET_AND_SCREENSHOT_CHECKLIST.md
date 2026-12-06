# 24 — Presentation Asset, Diagram & Screenshot Checklist

> **Privacy Gate Before Capturing Any Visual:** Every screenshot and screen recording prepared for the 25-slide leadership presentation MUST use **synthetic sample data only** (e.g., `"Demo Citizen Test"`, `BVA-TEST1`, stock avatar). Inspect every captured image before placing it in slides to verify zero real citizen PII, emails, phone numbers, or server URLs/secrets appear.

---

## 1. Required Application Screenshots (`16` Captures)

| Asset ID | Target Slide(s) | Route / State to Capture | Viewport | Exact Framing & What Must Be Visible |
|---|---|---|---|---|
| **SS-01** | Slides 1, 6 | `/` (`#home-hero`) | Desktop `1440×900` | Full hero banner, BVA branding, 3D Glass Whistle visible cleanly behind alabaster canvas, crisp top Navbar. |
| **SS-02** | Slides 6, 16 (Highlight 5) | `/` (3 stitched crops: Marathi, Hindi, English) | Desktop `1440×900` | Same hero + header shown side-by-side in `मराठी`, `हिंदी`, and `ENG` demonstrating clean Devanagari rendering. |
| **SS-03** | Slide 5 | 4-tile grid: `/#nagarsevak-roster`, `/jansampark-karyalay`, `/#home-development` (Surya 403 MLD), `/explore-vasai-virar` | Desktop `1440×900` | Searchable 70 Nagarsevaks, 17+1 Jansampark office drawer + Directions button, Surya MLD bar, 63-pin Google Map. |
| **SS-04** | Slides 7, 10 | `/#bva-membership` (Registration Form) | Desktop + Mobile `390×844` | Filled synthetic registration form showing live Vasai–Virar locality auto-suggestion chips & ward match. |
| **SS-05** | Slide 8 | `/#bva-membership` (CR80 Card Preview) | Desktop `1280×800` | Front & Back ISO ID-1 (`85.60×53.98 mm`) digital card for synthetic test member + PDF/PNG download buttons. |
| **SS-06** | Slide 9 | `/#bva-membership` (Verify Tab) | Mobile `390×844` | Verified Active green badge on synthetic `BVA-XXXXX` lookup + browser camera QR scanner button. |
| **SS-07** | Slide 13 | `/ops` (Login + TOTP MFA Screen) | Desktop `1280×800` | Clean Operations Centre login gate showing 6-digit Authenticator MFA prompt (zero real credentials). |
| **SS-08** | Slide 12 | `/ops` (`Overview` Tab) | Desktop `1440×900` | Executive KPI summary cards, 15-tab navigation sidebar/strip, and 4-source enrollment reconciliation totals. |
| **SS-09** | Slides 12, 13 | `/ops` (`Records` Tab + Member Profile Drawer) | Desktop `1440×900` | Profile drawer showing default masked mobile (`••••••0001`), masked DOB, Reveal PII button & Revisions tab. |
| **SS-10** | Slide 13 | `/ops` (`Staff & Audit` + `Support` Tabs) | Desktop `1440×900` | Role list (`7` RBAC roles) + append-only `bva_ops_audit_logs` showing synthetic reveal/edit timestamps. |
| **SS-11** | Slides 10, 11 | `/ops` (`Wards` & `Referral Codes` Tabs) | Desktop `1440×900` | 19-ward directory rollup + global `bva_referral_codes` registry showing Direct/Member/Rep/Named sources. |
| **SS-12** | Slide 14 | `/ops` (`Analytics` & `Exports` Tabs) + Opened Excel `.xlsx` | Desktop `1440×900` | Aggregate analytics showing `<5 (Suppressed)` privacy badge + opened 2-sheet Excel workbook (`Summary` + `Data` with Marathi intact). |
| **SS-13** | Slide 15 | `/event` (Dashboard & Create Event Form) | Mobile `390×844` | Isolated mobile-first Event Portal header (`BVA Event Attendance Portal`), event cards & Create Event form. |
| **SS-14** | Slide 16 | `/event/:id/scan` (Green Check-In) | Mobile `390×844` | Active rear-camera QR viewfinder frame + Green `"Checked In"` confirmation banner for synthetic test member. |
| **SS-15** | Slide 16 | `/event/:id/scan` (Amber Duplicate) + `/event/:id/attendance` | Mobile `390×844` (2-up) | Left: Amber `"Already Checked In"` duplicate alert with original time; Right: Live Attendance list & Export button. |
| **SS-16** | Slide 17 | `/` (`390×844` & `360×800` frames) | Mobile `390×844` | Mobile Hero, Mobile Vertical Timeline (`mobile-vertical-timeline`), and safe-area Mobile Bottom Navigation bar. |

---

## 2. Custom Presentation Diagrams & Visual Charts (`6` Graphics)

| Asset ID | Target Slide(s) | Visual Type | Source Reference |
|---|---|---|---|
| **DIAG-01** | Slide 2 | **4-Pillar Platform Wheel:** Public Portal <-> Membership & Cards <-> 7-Role `/ops` CRM <-> Isolated `/event` QR Scanner | Report `01` |
| **DIAG-02** | Slide 4 | **Before vs. After 4-Row Operational Comparison** (Paper Forms / Shared Excel / Ward Guesswork / Paper Rally Sheets vs. Digital BVA Platform) | Report `15` |
| **DIAG-03** | Slide 18 | **Mumbai Cloud Architecture Diagram:** Vercel Edge SPA -> SSRF-Guarded `/api/*` Proxy -> Google Cloud Run (`asia-south1`) -> Cloud SQL PostgreSQL (`35` tables) + Planned GCS/Redis | Report `10` (Mermaid Diagram 1) |
| **DIAG-04** | Slide 15 & 19 | **Security Isolation & Launch-Blocker Checklist:** Public Zone vs. Isolated `/event` Zone vs. MFA-Protected `/ops` Zone + Phase 1 Closure Checklist | Reports `10`, `11` |
| **DIAG-05** | Slide 20 | **3-Stage Scaling Ladder:** Pilot (`≤5K`) -> Hardened Phase 1 (`50K–2L`) -> Phase 2 High-Scale (`10L–35L` + empirical k6 proofs) | Reports `11`, `13`, `14` |
| **DIAG-06** | Slides 17, 21, 22, 23 | **Executive Financial & Performance Charts:** Bundle Reduction (`4.29 MB -> <250 kB`), 8-Module `₹10,00,000` Breakdown Bar, Separated AMC (`₹45K/mo`) vs. Cloud Scale Table, 4-Milestone Timeline (`30/25/25/20%`) | Reports `04`, `12`, `13`, `14`, `19` |

---

## 3. Recommended Backup Screen Recordings (`3` Short Clips — Offline Demo Insurance)

| Clip ID | Duration | Content Recorded (Synthetic Data Only) | Used If... |
|---|---:|---|---|
| **VID-01** | 45 sec | Homepage scroll showing 3D Glass Whistle, instant `मराठी -> हिंदी -> ENG` switching, and `71/115` jump to 70 Nagarsevaks | Projector GPU disables WebGL or venue Wi-Fi stalls |
| **VID-02** | 60 sec | Synthetic member registration -> locality auto-suggest -> instant CR80 PDF card download -> QR verification lookup | Live staging API or database is unreachable |
| **VID-03** | 45 sec | Smartphone screen recording of `/event/:id/scan` scanning a test QR card twice (Green Checked-In -> Amber Duplicate) + Live Attendance count | Venue lighting, HTTP restrictions, or phone mirroring fails |

---

## 4. Printable Meeting Handouts (Optional High-Impact Leave-Behinds)
1. **1-Page Executive Summary Sheet:** Export `21_EXECUTIVE_PRESENTATION_ONE_PAGE_SUMMARY.md` as a clean 1-page A4 PDF handout.
2. **Sample Synthetic PVC/Paper CR80 Card:** Print 2 laminated sample test cards (`85.60 × 53.98 mm`) for `"Demo Citizen Test"` so leadership can physically hold the card and scan its QR code on their own smartphones during the meeting!
