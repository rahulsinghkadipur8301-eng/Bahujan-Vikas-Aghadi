# Bahujan Vikas Aaghadi (BVA) Website — Operations, Membership, Referral & Content Management Report

**Audit Scope:** Complete 20-Step Membership Registration Workflow, Strict Code Formats & 4-Source Referral Engine, Nagarsevak & Named-Person Management, Digital Card & Front-QR Specification, Module-by-Module Operations Centre Audit, User Journey Maps (A–G), and Daily Content Management Guide.  
**Date:** 2026-11-30 | **Status:** Read-Only Verified Audit `[VERIFIED IN CODE]` `[VERIFIED IN DATABASE]`

---

## 1. Public Membership Section Architecture (`#bva-membership`)

The public membership hub (`src/components/membership/BvaMembershipSection.tsx`, `3,256` lines) enforces **exactly two public tabs** in Marathi, English, and Hindi (`MEMBERSHIP_TAB_LABELS` in `src/utils/membershipRules.ts`):

1. **Tab 1 — Become a BVA Member** (`सदस्य व्हा` / `सदस्य बनें`): Voluntary registration with live draft CR80 card preview.
2. **Tab 2 — My BVA Membership Card** (`माझे सदस्य ओळखपत्र` / `मेरा सदस्य पहचान पत्र`): Front-of-card QR camera scanner (`jsQR`, zero video upload), photo/screenshot QR decoder, or exact membership-number lookup, plus mobile-verified personal card unlock.

**Honesty & Identity Guardrail `[VERIFIED IN CODE]`:** The platform explicitly never claims to verify Aadhaar ownership, voter-roll status, or government identity. It records voluntary party membership with anti-duplicate and privacy safeguards.

---

## 2. End-to-End 20-Step Membership Registration Flow `[VERIFIED IN CODE]`

1. **Entry & Language Selection**: Citizen opens `#bva-membership` (or taps the royal-blue `Member` tab in `MobileBottomNav.tsx`) and selects preferred card language (`mr`, `en`, `hi`).
2. **Portrait Upload & Crop**: Citizen uploads JPEG/PNG/WebP portrait (max `8 MB` source; client crops with `zoom` `1.0–2.4`, `offsetX/Y` `-50..+50%` and compresses to `<= 450 KB` data URL).
3. **Identity & Contact Input**: Enters `Full Name` (`2–64` chars), `Mobile Number` (10-digit Indian mobile, kept private), and `Date of Birth`.
4. **Live Draft Preview**: Right-hand sticky `MembershipCardPreview.tsx` updates in real time on-device (`Draft preview stays local on your device until you submit`); QR box remains an empty gold-outlined placeholder until saved.
5. **Jurisdiction, Town/Station & Locality Selection**: Fetches `/api/memberships/locations` (94 verified localities + 295 multilingual aliases across 4 towns in `VVCMC`).
6. **Assisted Municipal Ward Suggestion**: Client calls `POST /api/memberships/suggest-wards` (`computeWardSuggestions`); displays suggested ward(s), requiring explicit applicant confirmation of `residentialWardId` / `residentialWardNumber`.
7. **Residential Address & PIN Code**: Enters `Address` (`8–180` chars) and optional 6-digit PIN.
8. **Optional Referral Code Entry & Pre-Validation**: Applicant may enter a `BVA-XXXXX`, `BVA-XXX`, `BVA-XXXX`, or legacy referral code; client calls `GET /api/memberships/referrals/validate?code=...` (rate-limited, non-PII validation showing owner category/status without leaking personal details).
9. **Optional Google Account Linking**: Member may optionally sign in with Google (`src/lib/firebase.ts` popup; ID token kept strictly in JS memory) to link card ownership.
10. **Voluntary & Public-Front Consent**: Applicant must explicitly check both `consentVoluntary` and `consentPublicCard`.
11. **Idempotency Key Generation**: Client attaches a unique `Idempotency-Key` HTTP header to prevent double issuance on flaky 4G mobile retries.
12. **Server Ingestion & Rate Limit**: `POST /api/memberships` (`1 MB` max JSON) enforces IP sliding-window limit (`25 / 15m`), optional Firebase Bearer verification, and strict field validation.
13. **Portrait EXIF Stripping & Sanitization**: `photoSanitizer.ts` validates magic bytes, strips all EXIF/GPS metadata, enforces `<= 450 KB`, computes `sha256`, and generates a random UUID `objectKey`.
14. **Cryptographic Protection**: `membershipSecurity.ts` computes HMAC-SHA256 blind index (`mobile_blind_index`) for indexed duplicate checking, async `scrypt` mobile/identity hashes (non-blocking event loop), and AES-256-GCM ciphertexts for mobile, DOB, and address.
15. **Atomic PostgreSQL Transaction**: `postgresMembershipStore.ts` begins a transaction: checks `idempotency_key` (returns existing record with `200` on replay), verifies confirmed ward, and enforces duplicate guards (rejects exact duplicate mobile or flags ambiguous cases to `bva_duplicate_cases`).
16. **4-Source Referral Classification**: If referral code was supplied, queries `bva_referral_codes` (`status = 'active'`) and sets `primary_enrollment_source` to exactly one of `DIRECT`, `WARD_REPRESENTATIVE`, `MEMBER_REFERRAL`, or `NAMED_PERSON_REFERRAL`.
17. **Global Unique Code Allocation**: Generates cryptographically random Crockford Base32 `BVA-XXXXX` (33,554,432 space), retrying automatically on uniqueness violation, and inserts into **both** `bva_referral_codes` (`owner_type = 'MEMBER'`) and `bva_memberships`.
18. **Portrait & Attribution Persistence**: Inserts sanitized portrait bytes into `bva_member_photos` and (if referred) inserts one immutable row into `bva_referral_records`.
19. **Immediate Personal Card Issuance**: Transaction commits; server returns `201 Created` with full `PersonalMembershipCardRecord` + short-lived in-memory Bearer token (`bva_pat_*`).
20. **Saved 3D Card Viewer & Export**: UI transitions to saved state, renders the live **Front-of-Card QR**, activates 3D front/back flip, and enables high-resolution Front PNG (`1620×1020`), Back PNG (`1620×1020`), and 2-page print-ready CR80 PDF (`243×153 pt` at 640 DPI) downloads.

---

## 3. Strict Referral Code System & 4-Source Attribution Engine `[VERIFIED IN CODE]`

### 3.1 Global Crockford Base32 Namespace (`src/utils/membershipRules.ts`)

Alphabet: `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (excludes ambiguous `I`, `L`, `O`, `U`). All active codes live in the single global `bva_referral_codes` primary-key table — guaranteeing zero collisions across owner types.

| Code Owner Type | Format | Random Chars | Total Capacity | Issuance Mechanism |
|---|---|---:|---:|---|
| **Member** (`MEMBER`) | `BVA-XXXXX` | 5 | `33,554,432` | Auto-issued upon registration; same code serves as both Membership Number and Member Referral Code (never a separate second code) |
| **Nagarsevak / Authorized Ward Representative** (`WARD_REPRESENTATIVE`) | `BVA-XXXXX` | 5 | `33,554,432` | Issued in `/ops` (`POST /api/ops/representatives`), tied to verified ward, role, and effective tenure dates |
| **Admin-Created Named Individual** (`NAMED_PERSON`) | `BVA-XXX` or `BVA-XXXX` | 3 or 4 | `32,768` (3-char) / `1,048,576` (4-char) | Issued in `/ops` (`POST /api/ops/named-referrals`) to named individuals without requiring a membership card |
| **Legacy Records** (`LEGACY`) | `BVA-XXXXX-XXXXX-XXXXX-XXXXX` / `W001-XXXX` | — | Preserved | Read-only backward-compatible lookup & attribution only; never newly issued |

**3-Character Capacity Safeguard (`evaluateThreeCharCapacity`):**
- `75%` (`24,576` used) → `warning` (UI recommends switching to `BVA-XXXX`)
- `92%` (`30,146` used) → `critical`
- `100%` (`32,768` used) → `exhausted` (hard stop on 3-char issuance)

### 3.2 Single-Source Reconciliation Invariant (`reconcileEnrollmentTotals`)

Every issued member is assigned **exactly one** `primary_enrollment_source`:
$$\text{Total Issued} \equiv \text{DIRECT} + \text{WARD\_REPRESENTATIVE} + \text{MEMBER\_REFERRAL} + \text{NAMED\_PERSON\_REFERRAL}$$
The Operations Centre continuously checks `discrepancy === 0` across live PostgreSQL aggregates.

---

## 4. Digital & Printable Membership Card & Front-QR Specification `[VERIFIED IN CODE]`

Verified directly from `src/utils/membershipCardCanvas.ts` and `src/utils/membershipRules.ts`:

| Specification | Exact Value |
|---|---|
| **Physical Standard** | ISO/IEC 7810 ID-1 / CR80 (`3.375 × 2.125 inches`, exact `27:17` aspect ratio) |
| **Logical Canvas Coordinate Space** | `1080 × 680 px` |
| **PNG Export Resolution** | `1620 × 1020 px` (`image/png`, front and back separate) |
| **PDF Export Specification** | `243 × 153 pt` landscape, **2 pages** (Page 1 Front, Page 2 Back), rasterized at `2160 × 1360 px` (**640 DPI**) via `jsPDF` |
| **Front-Side Layout** | Top-left yellow rounded badge (`#FFF000`) with BVA whistle mark; bilingual party lockup; gold `Membership Card` subtitle; top-right Hitendra Thakur portrait cutout with alpha bottom fade; left gold-bordered member portrait frame (`204×294`); center column (`Full Name`, gold monospace `Member Number`, `Station / Town`, `Date of Issue`); **right dedicated Front QR box (`280×280`, pure white `#FFFFFF` surround, pure black `#000000` modules, ISO 4-module quiet zone, Error Correction Level `M`)**; deep navy footer (`#071A47`) with `बहुजनांचा आवाज. विकासाचा ध्यास.` + region line |
| **Back-Side Layout (Personal Unlocked)** | Same royal-blue chrome with top-right Kshitij Thakur cutout (`kshitij_card_cutout.png`); **NO QR code**; **NO repeated member number**; spacious `Date of Birth` (left) + gold `Confirmed Municipal Ward Number` (right) + multi-line `Residential Address`; footer `आम्ही अप्पांचे, अप्पा आमचे.` |
| **Back-Side Layout (Public QR Scan — Locked)** | Displays a privacy-shielded panel (`protectedReverseTitle` + `protectedReverseNote`) showing optional Ward Number only — **Date of Birth, Mobile Number, and Residential Address are NEVER sent by `GET /api/memberships/:code`**. |
| **QR Payload URL** | `{PUBLIC_SITE_ORIGIN}/?member=BVA-XXXXX#bva-membership` |
| **Client-Side Scanning** | `BvaQrScannerPanel.tsx` uses `getUserMedia` + `jsQR` locally in browser RAM (zero video frames uploaded) plus photo/screenshot upload decoding. |

---

## 5. BVA Membership Operations Centre (`/ops`) — Module-by-Module Audit `[VERIFIED IN CODE]`

**Official Name:** `BVA Membership Operations Centre` / `सदस्यत्व व्यवस्थापन केंद्र`  
**Access Entry:** Understated `Restricted Access` (`अधिकृत प्रवेश`) lock-icon link at the bottom of the public hamburger menu, or direct URL `/ops` (aliases: `/operations`, `/ops-centre`, `/admin`).  
**Visual Theme:** Clean enterprise slate-white workspace (`#F7F9FC`) with collapsible deep-navy sidebar (`#10285D`), bilingual English/Marathi toggle, and zero marketing animations.

### 5.1 7-Role RBAC & 21-Permission Governance Matrix (`src/server/opsRbac.ts`)

| Role (`StaffRole`) | Scope Summary | Can Reveal PII? | Can Edit/Cancel Members? | Can Manage Staff? |
|---|---|---:|---:|---:|
| **`system_owner`** | Full governance (all `21` permissions), staff & role admin, session revocation | Yes (audited) | Yes | Yes |
| **`ops_manager`** | Member corrections, QR ops, cancellations, duplicates, wards, referrals, support (`17` perms) | Yes (audited) | Yes | No |
| **`ward_coordinator`** | Official ward directory management, member ward corrections, aggregate ward counts (`7` perms) | No | Ward only | No |
| **`rep_coordinator`** | Nagarsevak/ward rep assignments (`BVA-XXXXX`), named referral codes (`BVA-XXX`/`XXXX`) (`6` perms) | No | No | No |
| **`support_agent`** | Exact-code lookup, support tickets (10 categories), detail/QR assistance (`9` perms) | Yes (audited) | Edit/QR (no cancel) | No |
| **`security_reviewer`** | Read-only oversight across records, staff, health, and append-only audit logs (`10` perms) | No | No | No |
| **`tech_operator`** | System health diagnostics, QR infrastructure ops, audit telemetry (`4` perms) | No | QR ops only | No |

### 5.2 All 11 Operational Modules (`src/views/OperationsCentreView.tsx`)

1. **Overview Dashboard (`OpsOverviewPanel.tsx`)**: Single-pass live PostgreSQL KPIs, 4-source enrollment breakdown with reconciliation invariant badge, privacy-suppressed (`<5` threshold via `applySmallLocalityPrivacyMask`) locality aggregates.
2. **Membership Records (`OpsMembersPanel.tsx` mode=`records`)**: Exact-code lookup, masked PII by default, reason-gated audited PII reveal (`POST /members/:code/reveal-pii`), audited detail edits, ward corrections, and membership cancellation/revocation.
3. **Card & QR Operations (`OpsMembersPanel.tsx` mode=`cards`)**: QR verification status checks, audited card reissue/revocation actions.
4. **Ward Directory (`OpsWardsAndRepsPanel.tsx`)**: Official VVCMC municipal ward list, member volume per ward, create/verify wards.
5. **Representatives & Codes (`OpsWardsAndRepsPanel.tsx`)**: Elected Nagarsevaks & authorized ward representatives, `BVA-XXXXX` code assignment, tenure dates, active/inactive toggle.
6. **Named & Global Codes (`OpsReferralRegistryPanel.tsx`, `1,235` lines)**: Global registry filterable across `MEMBER`, `WARD_REPRESENTATIVE`, `NAMED_PERSON`; 3-char (`BVA-XXX`) capacity gauge (`32,768` limit); create named individual codes (`BVA-XXX` / `BVA-XXXX`); pause/revoke/replace codes with attribution preservation.
7. **Referrals & Reconciliation (`OpsGovernancePanel.tsx`)**: Attribution ledger, reconciliation verification, audited attribution corrections.
8. **Duplicate Review (`OpsGovernancePanel.tsx`)**: Pending duplicate-case queue with 4 resolution states (`pending`, `distinct_confirmed`, `clarification_requested`, `duplicate_resolved`).
9. **Member Support (`OpsGovernancePanel.tsx`)**: Full ticketing across **10 structured categories** (`lost_card_or_number`, `qr_lookup_failure`, `photo_reupload_request`, `name_or_address_correction`, `wrong_ward_correction`, `language_change`, `referral_code_issue`, `duplicate_registration_help`, `membership_cancellation_request`, `privacy_data_request`).
10. **Staff & Audit Logs (`OpsGovernancePanel.tsx`)**: Staff provisioning, role management, instant session revocation, and filterable append-only audit log explorer.
11. **System Health (`OpsGovernancePanel.tsx`)**: Live PostgreSQL ping latency, table counts, recent server error telemetry (`bva_ops_telemetry_events`).

---

## 6. End-to-End User Journey Maps (Journeys A–G)

| Journey | Persona | Flow & Touchpoints | Friction / Risk Points Observed |
|---|---|---|---|
| **A. Citizen Discovery** | Vasai–Virar resident on 4G Android | Lands on `/` → sees Hero (Appa & Dada) → taps `About`, `Development`, `Explore`, or `70 Nagarsevaks` via `Navbar` or `MobileBottomNav` | `6.6 MB` JS bundle + uncompressed PNGs delay first paint on slow 4G |
| **B. Direct Membership Signup** | First-time mobile citizen | Taps blue `Member` bottom nav → uploads selfie → enters details → confirms suggested VVCMC ward → accepts consents → receives instant `BVA-XXXXX` Front-QR card → downloads PDF | Photo upload & crop smooth; if >2 Cloud Run instances hit `max_connections=50` during rally, `POST /api/memberships` can 503 |
| **C. Referred Enrollment** | Citizen recruited by Nagarsevak or volunteer | Enters `BVA-XXXXX` (Nagarsevak/Member) or `BVA-XXX`/`BVA-XXXX` (Named Person) → sees verified non-PII badge → submits → attribution recorded in `bva_referral_records` | Clean UX; zero referrer PII leaked |
| **D. Public QR Verification** | Booth worker / verifier | Scans Front-of-Card QR with phone camera or `Tab 2` scanner → opens `/?member=BVA-XXXXX#bva-membership` → sees verified Front Card ONLY (`active`/`cancelled`/`revoked`) | Fast PK lookup; reverse-of-card DOB/address strictly withheld |
| **E. Existing Member Card Retrieval** | Returning member needing PDF reprint | Opens `Tab 2` → scans card / enters `BVA-XXXXX` → taps Unlock → verifies registered mobile (or Google Sign-In) → unlocks Back of Card & downloads 640-DPI CR80 PDF | Smooth; `bva_pat_*` token stays in memory so page refresh requires quick re-unlock (intentional privacy choice) |
| **F. Representative / Admin Code Issuance** | `rep_coordinator` or `system_owner` | Opens `/ops` → Email+Password + 6-digit TOTP MFA → `Representatives` or `Named & Global Codes` → assigns `BVA-XXXXX` or `BVA-XXX`/`XXXX` → immediately usable publicly | Requires 2FA authenticator app; every action logged immutably |
| **G. Support & Governance Resolution** | `support_agent` / `ops_manager` | Opens `/ops` → looks up member by exact code → creates support ticket → logs reason to reveal PII → corrects spelling/ward or reissues QR → closes ticket | Strict audit trail; `security_reviewer` can audit every reveal afterward |

---

## 7. Daily Content Management vs Developer-Required Updates `[VERIFIED IN CODE]`

A critical operational reality of the current architecture: **The Operations Centre (`/ops`) manages membership, wards, representatives, referral codes, support, and governance — it does NOT manage public website editorial content.** (Note: `src/components/AdminCMSModal.tsx` is a legacy `localStorage`-only component not connected to PostgreSQL.)

| Task | Who Can Perform It Today? | Where / How? |
|---|---|---|
| Look up / edit / cancel member records, reissue QR, resolve duplicates/support | **Authorized BVA Staff** (no developer needed) | `/ops` Operations Centre (live PostgreSQL) |
| Add/edit verified VVCMC Wards, Nagarsevak `BVA-XXXXX` codes, Named-Person `BVA-XXX`/`XXXX` codes | **Authorized BVA Staff** (`ward_coordinator` / `rep_coordinator` / `system_owner`) | `/ops` Operations Centre (live PostgreSQL) |
| Provision/revoke staff accounts, inspect audit logs & system health | **`system_owner` / `security_reviewer` / `tech_operator`** | `/ops` Operations Centre (live PostgreSQL) |
| Publish news articles, press releases, speeches, or update election results | **Developer Required** (code edit + build + deploy) | `src/data/dossier/newsMediaLocalities.ts`, `src/data/electionsData.ts`, `src/data/bvaData.ts` |
| Add/change hero portraits, videos, posters, or gallery photos | **Developer Required** (file upload to `public/` + `imageRegistry.ts` + deploy) | `public/images/*`, `public/videos/*`, `src/data/imageRegistry.ts` |
| Update Jansampark Karyalay addresses, 70 Nagarsevak public roster cards, or Vasai–Virar tourism pins | **Developer Required** (code edit + deploy) | `src/data/dossier/jansamparkOffices.ts`, `src/data/membersData.ts`, `src/data/destinations.ts` |
| Modify Membership Card artwork, party slogans, or CR80 layout | **Developer Required** (protected by design contract) | `src/utils/membershipCardCanvas.ts`, `src/utils/membershipRules.ts` |
