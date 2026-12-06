# 06 — Ward Directory, Locality Mapping & Referral Administration System

> **Critical Governance Distinction (Code-Configured vs. Official Municipal Data):** All counts below reflect **code-configured seed data** in `src/server/wardSeed.ts` and `src/data/dossier/wardProfiles.ts`. They must **not** be represented as officially gazetted Vasai–Virar City Municipal Corporation (VVCMC) legal boundary maps without formal verification and sign-off from BVA leadership and VVCMC ward records.

---

## 1. Normalized Vasai–Virar Geographic Data Model

The platform models Vasai–Virar's urban geography across **6 relational PostgreSQL tables** (`src/db/schema.ts:84-195`):

| Entity Level | Table Name | Code-Configured Count | Verified Examples (`wardSeed.ts`) |
|---|---|---|---|
| **Municipal Jurisdiction** | `bva_municipal_jurisdictions` | **1** | Vasai–Virar City Municipal Corporation (VVCMC) |
| **Towns / Railway Stations** | `bva_towns_stations` | **4** | Vasai, Virar, Nalasopara, Naigaon (contextual sub-regions) |
| **Wards** | `bva_wards` | **19** (`VVCMC-W01` .. `VVCMC-W19`, aligned with `WARD_GEO_PROFILES`) | `VVCMC-W01` (Arnala, Agashi & North Virar West), `VVCMC-W03` (Global City, Chikhaldongre & Dongarpada), `VVCMC-W04` (Manvelpada, Phoolpada, Jivdani Road & Chandansar) |
| **Localities / Areas** | `bva_localities` | **94** | Mapped to stations/towns & PIN codes |
| **Multilingual Aliases** | `bva_locality_aliases` | **295** | English, Marathi (Devanagari), Hindi spellings & colloquial variants |
| **Ward–Locality Relations** | `bva_ward_locality_relations` | **168** | Primary and secondary/boundary ward associations |

*Note on Official VVCMC Structure:* VVCMC comprises 29 multi-member prabhags / 115 municipal seats (70 BVA Nagarsevaks are listed in `src/data/dossier/nagarsevaks2026.ts`). The current backend ward seed maps **19** operational ward profiles (`VVCMC-W01`..`W19`) covering 94 localities. Expanding or aligning every ward record to the exact 29-prabhag / 115-seat administrative taxonomy is supported cleanly via `POST /api/ops/wards` (`wards:manage` permission) without schema changes.

---

## 2. Automatic Ward Suggestion & Lookup Engine

- **Endpoints:**
  - `GET /api/memberships/wards` — Returns verified active wards.
  - `GET /api/memberships/locations` — Returns full hierarchical bundle (jurisdictions, towns, wards, localities, aliases).
  - `POST /api/memberships/suggest-wards` — Accepts user-entered town/station, locality text (English, Marathi, or Hindi), and 6-digit PIN code; computes ranked ward recommendations via `src/utils/wardSuggestionRules.ts`.
- **Verified Logic (`wardSuggestionRules.test.ts` & `wardLookupMath.test.ts` — PASSING):**
  1. **Contextual Town Filtering:** Restricts locality matches to the chosen station/town when selected so identically named areas do not collide.
  2. **Alias & PIN Matching:** Matches Devanagari aliases, common English spelling variations, and Vasai–Virar PIN codes (`401201`–`401305` range).
  3. **Honest Boundary Handling:** Ranks primary ward first, flags boundary/neighboring wards transparently when a locality spans ward lines, and refuses to fabricate a ward match when input is ambiguous.
- **Administrative Ward Correction (`POST /api/ops/members/:code/correct-ward`):**
  - Authorized staff (`wards:correct_member_ward`) can reassign a member's ward with a mandatory reason.
  - Appends an immutable record to `bva_ward_corrections` (old ward, new ward, actor, timestamp) and `bva_ops_audit_logs`.
- **Admin Directory Endpoints (`opsWardsV7Router.ts`):**
  - `GET /api/ops/wards/directory` — Ward-wise membership rollup and verification status.
  - `GET /api/ops/wards/:wardId/detail` — Deep drill-down of localities, representatives, and membership breakdown for a specific ward (reachable via deep-link `/ops/wards/VVCMC-W01`).

---

## 3. Global Referral & Single-Source Enrollment Attribution System

### A. Four Enrollment Sources (Mutually Exclusive Single-Source Attribution)
Every member registration is attributed to **exactly one** source in `bva_referral_records`, enforcing the mathematical reconciliation invariant tested in `src/server/opsRbac.ts:277-296`:

> **Total Issued Members = Direct Registrations + Ward Representative Referrals + Member Referrals + Named-Person Referrals** (`discrepancy === 0`)

| Source Category | Code Format | Generator / Issuing Rule | Registry Table |
|---|---|---|---|
| **1. Direct Registration** | *(None entered)* | Citizen registered directly on public portal | `bva_referral_records` (`source_type = 'direct'`) |
| **2. Member Referral** | `BVA-XXXXX` (5-char Crockford Base32) | Automatically issued on member registration (= member's permanent membership ID) | `bva_referral_codes` + `bva_memberships` |
| **3. Ward Representative / Nagarsevak Referral** | `BVA-XXXXX` (5-char CSPRNG Crockford Base32) | Issued by `rep_coordinator` / `system_owner` via `POST /api/ops/representatives` | `bva_referral_codes` + `bva_representatives` |
| **4. Named-Person Referral (Admin Owner)** | `BVA-XXX` (3-char) or `BVA-XXXX` (4-char CSPRNG) | Issued by `rep_coordinator` / `ops_manager` / `system_owner` via `POST /api/ops/named-referrals` | `bva_referral_codes` + `bva_named_referral_owners` |

### B. Anti-Collision & Governance Controls
- **Global Code Registry (`bva_referral_codes`):** Single canonical table guaranteeing that no member code, representative code, or named-person code can ever collide across categories.
- **Public Live Validation (`GET /api/memberships/referrals/validate?code=...`):** Lets the registration form validate a referral code in real time and show whether it is active before submission.
- **Lifecycle Administration (`/ops` -> `referral_codes` & `referrals` tabs):**
  - `GET /api/ops/referral-codes` & `GET /api/ops/referral-codes/:code` — Search registry, inspect code status and total attributed sign-ups.
  - `PATCH /api/ops/referral-codes/:code/status` — Suspend/deactivate or reactivate a referral code.
  - `POST /api/ops/referral-codes/:code/replace` — Rotate/replace a compromised or retired referral code while preserving historical attribution integrity.
  - `PATCH /api/ops/referrals/:id/correct` — Audited correction of misattributed enrollment source with full audit trail.

---

## 4. Known Limitations & Recommendations
1. **Official Ward Master Alignment:** Confirm with BVA leadership whether all 29 VVCMC prabhags / 115 seats should be mapped 1:1 into `bva_wards` prior to full municipal rollout.
2. **Duplicate Index Cleanup:** `bva_representatives.referral_code`, `bva_named_referral_owners.active_referral_code`, and `bva_referral_records.new_membership_code` currently carry redundant duplicate unique indexes (`docs/audit/04`); prune during Phase 1 schema cleanup.
3. **Reference Data Caching:** `GET /api/memberships/wards` and `/locations` are read-heavy static reference tables — cache in Redis/CDN with invalidation on `POST /api/ops/wards` to avoid unnecessary database reads during enrollment spikes.
