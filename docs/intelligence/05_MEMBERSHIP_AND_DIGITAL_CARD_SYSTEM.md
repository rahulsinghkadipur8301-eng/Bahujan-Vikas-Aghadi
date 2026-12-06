# 05 — Membership Registration, Digital Card & QR Verification System

> **Verification Status:** `IMPLEMENTED / LOCALLY VERIFIED` across `src/components/membership/*`, `src/utils/membershipRules.ts`, `src/server/membershipApiRouter.ts`, `src/server/postgresMembershipStore.ts`, `src/server/membershipSecurity.ts`, and `src/server/photoSanitizer.ts` (`130/130` local unit tests passing). Physical smartphone card download QA and live production verification remain pending.

---

## 1. End-to-End Membership Registration Flow

### A. Public Registration Form (`BvaMembershipSection.tsx` & `membershipRules.ts`)
- **Location:** Homepage section `#bva-membership` (reachable in one tap from `MobileBottomNav`, desktop `Navbar`, or `/#bva-membership`).
- **Required Citizen Fields:** Full name, date of birth, gender, 10-digit Indian mobile number, residential address, 6-digit PIN code, town/locality selection, assigned residential ward (`VVCMC-W01`..`W19`), member photograph, and explicit digital consent checkbox.
- **Optional Fields:** Preferred card language (`mr`, `en`, `hi`, `gu`), mother tongue, optional referral code (`BVA-XXXXX` for member/representative or `BVA-XXX`/`BVA-XXXX` for named admin referral owner), optional Firebase account linking.
- **Client & Server Validation:** Pure shared validation rules in `src/utils/membershipRules.ts` enforce strict field lengths, Indian 10-digit mobile syntax, valid 6-digit PIN, minimum age/DOB format, and consent confirmation — re-validated identically on the server inside `POST /api/memberships`.

### B. Photograph Upload & Sanitization (`src/server/photoSanitizer.ts`)
1. Client compresses/encodes the uploaded JPEG/PNG/WebP portrait into a base64 data URL.
2. Server enforces strict regex MIME match (`image/jpeg`, `image/png`, `image/webp`) and byte ceiling (`<= 450 KB` via `FIELD_LIMITS.maxPhotoBytes`).
3. Server validates binary magic headers (`0xFF 0xD8 0xFF` for JPEG, 8-byte PNG signature, `RIFF...WEBP` for WebP) — preventing spoofed SVG/HTML script uploads.
4. Server strips embedded privacy metadata:
   - **JPEG:** Strips `APP1`–`APP15` (EXIF GPS/camera model, XMP, IPTC, ICC) and `COM` segments (`stripJpegMetadata`).
   - **PNG:** Strips `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `pHYs` chunks (`stripPngMetadata`).
   - **WebP:** Strips `EXIF` and `XMP ` RIFF chunks (`stripWebpMetadata`).
5. Persisted in `bva_member_photos` with a UUID `object_key` and SHA-256 checksum.
   - **Scale Caveat:** Storing Base64 text in PostgreSQL (`data_base64`) adds ~34% storage overhead and becomes costly/slow beyond ~50,000–1,00,000 members. Migrating to private Google Cloud Storage (GCS) is planned in the scaling roadmap.

### C. Cryptographic Membership ID & Atomic Persistence
- **ID Format:** `BVA-XXXXX` generated via `crypto.randomBytes(5)` mapped onto the unambiguous 32-character Crockford Base32 alphabet (`CROCKFORD_ALPHABET` — excludes `I`, `L`, `O`, `U` to avoid human misreading).
- **Space & Collision Handling:** `32^5 = 33,554,432` possible codes with automatic collision retries (`recordCollisionRetry()`) backed by global `UNIQUE` constraints on both `bva_memberships.membership_code` and `bva_referral_codes.code`.
- **Idempotency & Double-Submit Protection:** Client sends `Idempotency-Key` header; repeated submissions return the exact existing member record (`recordIdempotentReplay()`) instead of creating duplicates.
- **Duplicate Review Queue:** Heuristic matching flags suspected duplicate registrations into `bva_duplicate_cases` for human staff review in `/ops` without falsely blocking legitimate family members sharing an address.
- **Mobile Privacy (`membershipSecurity.ts:50-102`):** Normalized 10-digit mobile numbers are hashed asynchronously using Node `crypto.scrypt` with a per-record 16-byte random salt (`v1:<salt>:<hex>`). Only `mobile_last4` is stored in plaintext for masked operator verification (`••••••1234`).
- **Atomic 5-Table Commit:** Registration atomically creates rows across `bva_member_photos`, `bva_memberships`, `bva_referral_codes` (issuing the member's own referral code = their `BVA-XXXXX`), `bva_referral_records` (recording the single enrollment source), and `bva_card_issuances` (version `1`).

---

## 2. Digital Membership Card System (`MembershipCardPreview.tsx`)

| Specification | Verified Implementation | Source Evidence |
|---|---|---|
| **Physical Standard** | **ISO/IEC 7810 ID-1 (CR80):** `85.60 mm × 53.98 mm` (standard credit/PVC card ratio `1.5858:1`) | `src/utils/cardDimensions.test.ts`, `MembershipCardPreview.tsx` |
| **Front-Side Layout** | BVA Emblem & branding header, member photograph, full name, permanent `BVA-XXXXX` membership number, assigned residential ward, locality, issue date | `MembershipCardPreview.tsx` |
| **Back-Side Layout** | Scannable high-contrast QR code encoding canonical verification URL, verification instructions, party disclaimer & support guidance | `MembershipCardPreview.tsx` |
| **Multilingual Support** | Card labels render in Marathi, English, or Hindi based on member preference | `MembershipCardPreview.tsx` |
| **Print-Ready PDF Export** | Client-side `jsPDF` (`4.2.1`) generates exact `85.60 × 53.98 mm` front/back card PDF | `MembershipCardPreview.tsx`, `package.json` |
| **PNG Image Export** | Client-side raster rendering generates downloadable PNG card images | `MembershipCardPreview.tsx` |
| **Barcode** | `NOT FOUND` — uses high-density 2D QR code (`qrcode` `1.5.4`), not 1D barcode | Code inspection |
| **Reissue & Revision History** | Staff with `members:card_qr_ops` can regenerate cards (`POST /api/ops/members/:code/regenerate-card`), incrementing `qr_token_version` and appending an immutable `bva_card_issuances` row | `opsMembersV7Router.ts:1013`, `schema.ts:554` |
| **Revocation / Cancellation** | Staff can revoke QR/card (`POST /api/ops/members/:code/qr-action`) or cancel membership (`POST /api/ops/members/:code/cancel`) | `opsRouter.ts:1129, 1206` |

---

## 3. Member Recovery & Personal Card Unlock

- Citizens who lose their downloaded card can unlock their personal card view anytime using:
  - `POST /api/memberships/:code/unlock` (validates `membershipCode` + 10-digit mobile number against `scrypt` hash in constant time via `crypto.timingSafeEqual`).
  - Returns a 30-minute HMAC-SHA256 bearer token (`bva_pat_<payload>.<sig>`, kept in JS memory only — never `localStorage`).
  - `GET /api/memberships/:code/personal` accepts either the short-lived `bva_pat_*` bearer token or an authenticated owner Firebase UID.

---

## 4. Public QR Verification System (`BvaQrScannerPanel.tsx` & `GET /api/memberships/:code`)

- **QR Payload:** Canonical verification URL referencing `PUBLIC_SITE_ORIGIN` + `BVA-XXXXX` code.
- **Verification Route:** `GET /api/memberships/:code` checks format, looks up member status (`active`, `inactive`, `revoked`, `cancelled`), writes a verification event to `bva_qr_verifications`, and returns the verification payload.
- **In-Browser QR Scanner (`BvaQrScannerPanel.tsx`):** Supports hardware `BarcodeDetector` API with automatic fallback to `jsQR` (`1.4.0`), rear/front camera toggle (`environment` / `user`), `playsInline` iOS compatibility, and clean `track.stop()` media teardown on unmount.

---

## 5. Known Security & Operational Limitations (Must Disclose Honestly)

1. **CRITICAL — Enumerable 5-Char Code & Public PII/Photo Exposure:** `BVA-XXXXX` (`33.55M` space) yields a **10.4% random guess hit rate** at 35 lakh members. Currently `GET /api/memberships/:code` is unauthenticated and returns full name, ward, locality, and `photoUrl`, while `GET /api/memberships/photos/:objectKey` serves member photos without auth. **Phase 1 Fix:** Sign QR URLs with HMAC/Ed25519 token (`?sig=...`), require signed token for full verification details/photo, add distributed rate limits, and extend new IDs (`8–10` chars) before high-scale campaigns.
2. **CRITICAL — Unsigned QR Codes:** Cards can currently be visually copied/forged if a member code is known. **Phase 1 Fix:** Embed server-verified cryptographic signature tied to `qr_token_version`.
3. **CRITICAL — No Bot/CAPTCHA Protection:** `POST /api/memberships` relies on process-local in-memory `SlidingWindowRateLimiter`. **Phase 1 Fix:** Add Cloudflare Turnstile + Redis rate limiting.
4. **HIGH — Secret Fallback Coupling:** `getTokenSecret()` (`membershipSecurity.ts:13-27`) falls back to `SQL_PASSWORD` or ephemeral random bytes if `MEMBERSHIP_TOKEN_SECRET` is unset. **Phase 1 Fix:** Fail-closed startup in production.
5. **MEDIUM — Physical Smartphone Download QA:** PDF/PNG downloads on iOS Safari (iOS 17/18) and physical PVC CR80 card printing (`300 DPI`) are `IMPLEMENTED / UNTESTED`.
