# 18 — 15-Minute Live Demonstration Script & Safe Fallback Playbook

> **Strict Privacy & Ethics Rule:** Use **ONLY synthetic fictional test data** during live demonstrations (e.g., `"Demo Citizen Test"`, synthetic mobile `9000000001`, synthetic DOB `1992-05-15`, sample stock headshot). **NEVER** display real citizen personal information, real phone numbers, real staff emails, or production database credentials on screen.

---

## Pre-Demo Preparation Checklist (30 Minutes Before Meeting)

1. **Test Environment:** Confirm local/staging URL is reachable over HTTPS (required for browser camera access on `/event/:id/scan` and QR verification) OR prepare `localhost:3000` on laptop + pre-recorded 60-second smartphone screen video for mobile camera demo.
2. **Seeded Synthetic Accounts (Non-Production Only):**
   - 1 Demo `/ops` Staff account (with TOTP authenticator app ready on presenter's phone).
   - 1 Demo `/event` Organizer login pre-tested.
   - 1 Pre-generated synthetic active member card PDF printed or open on a second phone screen (so you can point Phone A's scanner at Phone B's QR code!).
3. **Offline Backup Pack Ready:** Keep high-resolution screenshots (`SS-01` through `SS-16` from Report `24`) and a 2-minute recorded screen capture saved locally on the laptop desktop in case venue Wi-Fi/4G drops.

---

## Complete 12-Step Walkthrough (Total Target: 14 Minutes + 1 Min Buffer)

| Step | Topic | Time | Exact Route / Anchor |
|---:|---|---:|---|
| 1 | Homepage & 3D Glass Whistle | 1:00 | `/` (`/#home-hero`) |
| 2 | Trilingual Language Switching | 0:45 | `/` (Header Switcher) |
| 3 | Public Synthetic Membership Registration | 2:00 | `/#bva-membership` |
| 4 | Digital CR80 Card Preview & Download | 1:00 | `/#bva-membership` |
| 5 | Public QR Verification | 1:00 | `/#bva-membership` (Verify Tab) |
| 6 | Administrative CRM Login (`/ops`) | 1:00 | `/ops` |
| 7 | Member Record, Masked PII & Ward Mgmt | 1:45 | `/ops` (`records`, `wards`) |
| 8 | Registration & Analytics Reporting + Export | 1:15 | `/ops` (`analytics`, `exports`) |
| 9 | Isolated Event Portal & Event Creation | 1:15 | `/event/login` -> `/event/create` |
| 10 | Mobile Camera QR Attendance & Duplicate Block | 1:30 | `/event/:id/scan` |
| 11 | Live Event Attendance & Export | 0:45 | `/event/:id/attendance` |
| 12 | Mobile Responsiveness Walkthrough | 0:45 | Chrome DevTools `390×844` / Physical Phone |

---

### Step 1 — Homepage & 3D Whistle (`1:00` | Route: `/`)
- **Required Setup:** Fresh browser tab at `/` (`1440×900`), scrolled to top (`scrollY = 0`), browser bookmarks hidden.
- **What to Click:** Slowly scroll down through `#home-hero`, `#home-about`, and click the `71 / 115 · 2026 VVCMC Mandate` button.
- **What to Say:** *"Here is the live BVA Digital Portal. Notice the custom 3D glass Whistle moving gently in the background as we scroll — an unmistakable brand signature. Clicking the 71/115 mandate metric jumps residents straight down to the searchable directory of all 70 elected BVA Nagarsevaks."*
- **Expected Screen Result:** Smooth hero & About section, 3D whistle orbits subtly, instant jump to `#nagarsevak-roster`.
- **Backup & Failure Fallback:** If WebGL is disabled on projector GPU, show `SS-01` and explain the built-in graceful `PerformanceFallback`.

### Step 2 — Trilingual Language Switching (`0:45` | Route: `/`)
- **Required Setup:** Visible top `Navbar`.
- **What to Click:** Click `मराठी`, pause 3 seconds, click `हिंदी`, pause 3 seconds, click `ENG` (or stay in Marathi if leadership prefers!).
- **What to Say:** *"With one tap, the entire portal — headings, navigation, ward directories, and forms — switches seamlessly across Marathi, Hindi, and English with proper Devanagari typography."*
- **Expected Screen Result:** Instant text switch across header, Hero, About, and Nagarsevak cards with zero layout break.
- **Failure Fallback:** Refresh if browser translation extension interferes (disable Chrome auto-translate beforehand).

### Step 3 — Public Membership Registration (`2:00` | Route: `/#bva-membership`)
- **Required Setup:** Synthetic test details + sample stock avatar image saved on desktop (`demo_avatar.jpg`, `<200 KB`).
- **What to Click:** Jump to `#bva-membership` -> enter `"Demo Citizen Test"`, synthetic DOB, synthetic mobile `9000000001`, select Town (`Virar`), type `"Global City"` or `"Manvelpada"` to trigger live ward suggestions -> select top suggested ward -> upload `demo_avatar.jpg` -> tick Consent -> click Submit.
- **What to Say:** *"Let's enroll a fictional test citizen. Notice how typing 'Global City' immediately suggests the matching Vasai–Virar ward automatically. When we upload the photo, our server strips hidden GPS/EXIF metadata, hashes the mobile number with `scrypt`, and commits everything atomically."*
- **Expected Screen Result:** Live ward suggestion chips appear; submission succeeds in `<2s` returning a fresh `BVA-XXXXX` code.
- **Likely Failure Points & Fallback:** Missing DB connection or slow Wi-Fi -> switch to pre-created synthetic test member + show `SS-04`.

### Step 4 — Digital CR80 Membership Card Generation (`1:00` | Route: `/#bva-membership`)
- **Required Setup:** Newly created synthetic member from Step 3.
- **What to Click:** Inspect Front & Back CR80 preview -> click **Download PDF** (open downloaded PDF briefly) and **Download PNG**.
- **What to Say:** *"Within seconds, the citizen holds a standardized ISO CR80 credit-card-sized digital ID — 85.60 by 53.98 millimeters — ready to keep on their phone or print directly onto a PVC card."*
- **Expected Screen Result:** Crisp front/back card displaying photo, `BVA-XXXXX`, ward, and QR code; PDF downloads cleanly.
- **Failure Fallback:** Open pre-downloaded synthetic sample PDF from desktop (`SS-05`).

### Step 5 — Public QR Verification (`1:00` | Route: `/#bva-membership`)
- **Required Setup:** Copy the synthetic `BVA-XXXXX` code from Step 3.
- **What to Click:** Switch to the Verify tab -> enter (or scan) `BVA-XXXXX` -> click Verify.
- **What to Say:** *"Any authorized verifier or citizen can confirm instantly whether a card is Active, Revoked, or Invalid. As noted in our audit, Phase 1 adds a cryptographic signature right inside this QR code so printed copies can never be forged."*
- **Expected Screen Result:** Green Verified Active status badge with member details.
- **Failure Fallback:** Show `SS-06`.

### Step 6 — Administrative CRM Login (`/ops`) (`1:00` | Route: `/ops`)
- **Required Setup:** Demo `/ops` credentials in password manager (never read password aloud or show plaintext).
- **What to Click:** Open `/ops` -> sign in with demo staff account -> complete TOTP 6-digit code if enabled -> land on `Overview` tab.
- **What to Say:** *"Now let's switch to the private Operations Centre at `/ops`, protected by `scrypt` passwords, authenticator-app MFA, and seven distinct staff roles across 28 permissions."*
- **Expected Screen Result:** Clean 15-tab Operations Dashboard loads showing live KPIs and source reconciliation.
- **Failure Fallback:** Show `SS-07` & `SS-08`.

### Step 7 — Member Record, Masked PII & Ward Management (`1:45` | Route: `/ops` -> `records`, `wards`)
- **Required Setup:** Authenticated `/ops` session.
- **What to Click:** Open `Records` -> search synthetic `BVA-XXXXX` -> open Member Profile Drawer (point out masked mobile `••••••0001` and masked DOB) -> click **Reveal PII** -> inspect `Ward Directory` (`wards` tab) -> briefly click `Staff & Audit` (`staff_audit` tab) showing the logged reveal action.
- **What to Say:** *"Notice that even inside the admin office, citizen mobile numbers and dates of birth are masked by default. Revealing them requires permission and writes an immutable entry straight into the audit log. Coordinators can also drill into any Vasai–Virar ward directory or record audited ward corrections."*
- **Expected Screen Result:** Masked values unlock on click; audit log records the exact action and timestamp.
- **Failure Fallback:** Show `SS-09`, `SS-10`, `SS-11`.

### Step 8 — Analytics & Audited Excel Export (`1:15` | Route: `/ops` -> `analytics`, `exports`)
- **Required Setup:** Authenticated `/ops` session.
- **What to Click:** Open `Analytics` (highlight `<5` privacy suppression on small counts) -> trigger an `.xlsx` export -> open downloaded Excel file showing `Summary` + `Data` tabs -> click `Exports` tab showing the newly recorded `Export ID`.
- **What to Say:** *"Notice two governance safeguards: first, small groups under five are automatically suppressed to protect privacy; second, every Excel export opens with Marathi text intact, includes a formal Summary sheet, and permanently logs who downloaded the file."*
- **Expected Screen Result:** Branded 2-sheet `.xlsx` downloads and appears in `Export Audit`.
- **Failure Fallback:** Open pre-generated synthetic sample `.xlsx` + show `SS-12`.

### Step 9 — Isolated Event Portal & Event Creation (`1:15` | Route: `/event/login` -> `/event/create`)
- **Required Setup:** Separate private/incognito tab (or mobile device) to prove `/event` is isolated from `/ops`.
- **What to Click:** Navigate to `/event/login` -> sign in with Demo Event Organizer account -> click **Create Event** -> enter `"Demo Ward Sabha — Virar West"`, set status `Open`, click **Create & Start Scanning**.
- **What to Say:** *"Now imagine a rally or ward meeting. Volunteers log into `/event` — a completely separate mobile portal with zero access to the private member CRM. Creating an event takes thirty seconds."*
- **Expected Screen Result:** Event creates cleanly and opens directly into `/event/:id/scan`.
- **Failure Fallback:** Show `SS-13`.

### Step 10 — Mobile QR Event Attendance & Duplicate Protection (`1:30` | Route: `/event/:id/scan`)
- **Required Setup:** Synthetic test member card QR displayed on Phone B (or enter synthetic `BVA-XXXXX` via Manual Code lookup if venue camera/HTTPS is unavailable).
- **What to Click:** Scan (or submit) the synthetic test member `BVA-XXXXX` **first time** (Green Checked-In!) -> immediately scan/submit the exact same `BVA-XXXXX` **second time** (Amber Already Checked-In!).
- **What to Say:** *"First scan: Green confirmation in two seconds. Now watch what happens if the same card is scanned again — even simultaneously at two different gates — the database blocks duplicates atomically and shows the original check-in time."*
- **Expected Screen Result:** First check-in -> Green success + count `1`; Second check-in -> Amber duplicate alert + count remains `1`.
- **Failure Fallback:** Use Manual Code entry inside `/event/:id/scan` if camera permission is blocked on HTTP; or play 30-second recorded mobile scan clip (`SS-14`, `SS-15`).

### Step 11 — Live Attendance Dashboard & Report (`0:45` | Route: `/event/:id/attendance`)
- **Required Setup:** Completed check-in from Step 10.
- **What to Click:** Tap **View Attendance** -> show live total (`1` unique check-in), recent check-in log, and Export button.
- **What to Say:** *"Leadership sees accurate live attendance immediately — and downloads a clean post-event attendance workbook with zero manual typing."*
- **Expected Screen Result:** Live attendee list shows synthetic test member and export button.
- **Failure Fallback:** Show `SS-15`.

### Step 12 — Mobile Responsiveness Preview (`0:45` | Route: `/` & `/jansampark-karyalay`)
- **Required Setup:** Chrome DevTools responsive view (`390×844` iPhone / `360×800` Android) or mirrored physical smartphone.
- **What to Click:** Toggle mobile view on `/` -> show Mobile Bottom Navigation bar, mobile vertical timeline, and open `/jansampark-karyalay` office finder.
- **What to Say:** *"Every public page adapts cleanly for mobile visitors with thumb-friendly bottom navigation and one-tap office directions — and our Phase 1 scope completes full speed optimization and physical iPhone/Android field QA before launch."*
- **Expected Screen Result:** Clean vertical mobile flow, visible bottom nav bar, zero horizontal overflow.
- **Failure Fallback:** Show `SS-16`.
