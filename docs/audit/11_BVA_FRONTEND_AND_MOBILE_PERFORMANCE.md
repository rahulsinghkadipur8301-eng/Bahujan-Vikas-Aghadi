# 11 — BVA Frontend, 3D Graphics & Mobile Performance Audit

**Audit Basis:** Direct non-destructive Vite 8.3.5 production build measurement (`/tmp/bva-audit-dist`), full `public/` static asset byte audit, and React/Three.js source inspection.  
**Real-Device Core Web Vitals Status:** **NOT MEASURED / NOT TESTED** on physical smartphones (iPhone Safari / budget Android Chrome on Indian 4G).

---

## 1. Measured Production Bundle & Asset Breakdown (CRITICAL PERFORMANCE DEFECT)

### A. Vite 8 Production JS & CSS Output (Measured)

| Output Asset | Raw Size | Gzipped Size | Severity | Audit Finding |
|--------------|----------|--------------|----------|---------------|
| **`index-Cv6H9J7F.js` (Main Entry Chunk)** | **4,291.93 kB (4.29 MB)** | **1,120.62 kB (1.12 MB)** | **CRITICAL** | **~8×–10× above recommended mobile budget (<150–200 kB gzip)!** Bundles Three.js, `@react-three/fiber`, `@react-three/drei`, `gsap`, `lenis`, `motion`, Firebase client, and `/ops` admin modules into the single initial download. Even a volunteer opening `/event/login` on a slow rally 4G network must download 4.29 MB of JS first! |
| `html2canvas.esm.js` | 199.40 kB | 46.74 kB | Acceptable (lazy) | Loaded on card export; watch mobile RAM spikes. |
| `index-BjV7gQJ_.css` | 179.38 kB | 26.53 kB | Good | Tailwind v4 utility CSS. |
| `index.es.js` (QR/utilities) | 151.41 kB | 48.90 kB | Moderate | Can be further split for registration/card routes only. |
| `EventPortalView.js` | 57.18 kB | 11.40 kB | Good (lazy) | Properly code-split, but still blocked behind the 4.29 MB main chunk! |
| `purify.es.js` | 30.01 kB | 11.98 kB | Good | DOMPurify chunk. |
| `EventMobileQrScanner.js` | 27.97 kB | 7.08 kB | Good (lazy) | Cleanly split. |
| `EventLiveAttendanceView.js` | 20.13 kB | 3.95 kB | Good (lazy) | Cleanly split. |

### B. `public/` Static Media Footprint (Measured: **87 MB Total**)

| Heavy Static Asset | Measured Size | Performance & Cost Risk |
|--------------------|---------------|-------------------------|
| `public/videos/appa_amche_bva.mp4` | **18 MB** | Autoplay/preload on mobile burns data & causes huge Vercel egress charges. |
| `public/videos/leader_rajesh_patil.mp4` | **9.1 MB** | Uncompressed desktop-grade MP4 served to mobile devices. |
| `public/videos/leader_kshitij_thakur.mp4` | **8.0 MB** | Same. |
| `public/videos/leader_hitendra_thakur.mp4` | **5.6 MB** | Same. |
| `public/images/surya_aerial_treatment_plant.png` | **4.0 MB** | Uncompressed PNG instead of AVIF/WebP (`~150–250 KB` target = 94% savings). |
| `public/images/surya_regional_water_supply_project.png` | **3.3 MB** | Same. |
| Additional PNG/JPG assets | **1.3–2.6 MB each** | Multiple multi-megabyte hero/gallery images. |
| `public/models/bva_whistle.glb` | **1.3 MB** | 3D GLB model (can be Draco/Meshopt-compressed to ~250–400 KB). |

---

## 2. Impact on Real-World Indian Mobile Users (Vasai-Virar Field Conditions)

- **Budget Android (₹8,000–₹15,000, 3–4 GB RAM, Snapdragon 4xx/MediaTek Helio, 4G/Congested Rally Cell Tower):**
  - Parsing and compiling **4.29 MB of minified JS** blocks the main thread for **3–8+ seconds** (severe Total Blocking Time / INP degradation).
  - Initializing a WebGL Three.js canvas (`@react-three/fiber`) alongside `gsap` + `lenis` + `motion` causes GPU memory pressure, thermal throttling, battery drain, and WebGL context loss (`webglcontextlost`) when switching apps or opening the camera.
- **ISO ID-1 (`85.60 mm × 53.98 mm`) Card Download on Mobile:**
  - `jsPDF` + `html2canvas` generates exact mm-dimension PDFs in code, **but** real-device verification across iOS Safari (Blob download vs new tab behavior), Android Chrome, and physical PVC card printers (`300 DPI` = `1011 × 638 px`) is **NOT TESTED**.

---

## 3. Concrete Frontend & Mobile Optimization Plan

1. **Aggressive Route-Level Code Splitting (Target: Main Chunk < 250 kB raw / < 80 kB gzip):**
   - Dynamically `React.lazy()` load: (a) the **3D Whistle WebGL scene** (`three`/`@react-three/fiber`/`drei`), (b) the entire **`/ops` Admin Portal**, (c) the **Membership Registration & Card Generator (`jspdf`/`html2canvas`)**, and (d) Firebase Auth SDK (load only when citizen login is clicked).
   - Ensure `/event/login`, `/event/*`, and `/verify/:code` load **ZERO** Three.js, GSAP, Lenis, or `/ops` code!
2. **Consolidate Animation Libraries:** Standardize on CSS animations + `motion` (or GSAP alone); remove redundant overlapping scroll/animation libraries (`lenis` + `gsap` + `motion` together).
3. **Adaptive 3D Degradation:** Detect `navigator.hardwareConcurrency <= 4`, `prefers-reduced-motion`, or low-end mobile WebGL and render a crisp static WebP/AVIF poster of the BVA Whistle instead of booting Three.js.
4. **Media Compression & CDN Offloading (Cut 87 MB -> ~15–20 MB):**
   - Convert all PNGs (`4.0 MB`, `3.3 MB`, etc.) to responsive **WebP/AVIF** (`< 200 KB` each) with `loading="lazy"` and explicit `width`/`height` (zero CLS).
   - Transcode MP4 videos to adaptive H.264/VP9 mobile bitrates with `preload="none"` + poster images, and host videos on **Google Cloud Storage + Cloud CDN** (never Vercel bandwidth).
   - Draco-compress `bva_whistle.glb` (`1.3 MB` -> `~300 KB`).
5. **Global React ErrorBoundary + Physical Device QA Matrix:** Wrap root `<App />` in a bilingual `ErrorBoundary` and execute Lighthouse + real-device QA on iPhone Safari (iOS 17/18) and budget Android Chrome (throttled 4G).
