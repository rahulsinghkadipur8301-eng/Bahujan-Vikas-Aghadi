# 04 — Frontend, 3D Graphics, Animation, Multilingual & Mobile Design Audit

> **Audit Basis:** Direct inspection of `src/index.css`, `src/App.tsx`, `src/components/bva3d/*`, `src/components/three/*`, `src/components/Navbar.tsx`, `src/components/MobileBottomNav.tsx`, `src/views/*.tsx`, `public/` media bytes (`87 MB`), and Vite 8 production build measurements cross-referenced from `docs/audit/11_BVA_FRONTEND_AND_MOBILE_PERFORMANCE.md`. Physical smartphone testing on iOS Safari / Android Chrome is explicitly **NOT TESTED** in this read-only audit.

---

## 1. Visual Design System & Brand Architecture

| Design Token / Element | Implemented Value | Source Evidence | Assessment |
|---|---|---|---|
| **Primary Brand Navy** | `#0A1B42` (Deep Civic Navy) & `#073997` (Royal Blue) | `src/App.tsx`, `src/index.css`, `HomeView.tsx` | High legibility against light alabaster surfaces; strong institutional authority. |
| **Signature Whistle Accent** | `#FFF033` (Electric Whistle Yellow) & `#D4A000` / `#F2CA52` (Royal Gold) | `HomeView.tsx`, `EventPortalView.tsx`, `Footer.tsx` | Unmistakable visual connection to BVA's Whistle symbol; used cleanly on dark navy text for WCAG contrast. |
| **Canvas Surface** | `#FAF9F5` (Warm Alabaster) & `#FFFFFF` / `#F4F2EC` | `src/App.tsx:591`, `Footer.tsx:34` | Avoids sterile stark white; gives editorial print-like clarity. |
| **Typography System** | Display headings (`font-display`), Devanagari Marathi/Hindi (`font-marathi`), monospace metrics (`font-mono tabular-nums`) | `index.html`, `src/index.css`, `marathiTypographyMath.test.ts` | Deliberate Devanagari typography sizing and line-height handling; tested via `marathiTypographyMath.test.ts` & `podiumTypographyRules.test.ts`. |
| **Layout Utilities** | `.bva-container`, `.bva-section`, `.bva-section-divider`, safe-area classes (`pt-safe`, `pb-safe`) | `src/index.css` | Consistent horizontal container rhythm across all 14 public views. |

---

## 2. 3D Graphics & WebGL Architecture

### Implemented 3D Modules (`20` source files across `src/components/bva3d/` & `src/components/three/`)
1. **Persistent Full-Viewport 3D Whistle (`BVA3DBackground.tsx`):**
   - Renders `public/models/bva_whistle.glb` (`1.3 MB`) using Three.js `0.187.0` and `@react-three/fiber` `9.8.2` (`@react-three/drei` is in `package.json` but imported in **0** source files — unused dependency!).
   - Uses custom glass/metallic material (`WhistleMaterial.ts`), ambient lighting (`SceneLighting.tsx`), scroll-linked camera rig (`ScrollCameraController.tsx`), flow ribbons (`GoldenBlueFlowRibbons.tsx`), particles (`GoldenBlueParticles.tsx`), and fallback detection (`PerformanceFallback.tsx`).
   - Correctly excluded on `/ops` and `/event` routes (`App.tsx:559-588`) so admin/scanner workflows avoid WebGL overhead — **however**, because `BVA3DBackground` is statically imported at the top of `src/App.tsx:13`, Three.js is still downloaded inside the main `4.29 MB` JS chunk even when opening `/event/login`!
2. **Inline Interactive 3D Whistle Emblem (`Whistle3DCanvas.tsx`):**
   - Embedded in the Elections section (`HomeView.tsx`) using procedural geometry (`bvaWhistleGeometry.ts`).
3. **Podium 3D Showcase (`KshitijPodium3DShowcase.tsx`):**
   - Interactive layered showcase inside the Education & Kala-Krida section.

### Verified 3D Strengths & Risks
- **Strengths:** Pure math modules (`bvaWhistleFlowMath.ts`, `plainWhistleIntegrity.ts`) are unit-tested (`130/130` suite); reduced-motion fallback exists.
- **Risks:**
  - Dual WebGL canvases (`BVA3DBackground` + `Whistle3DCanvas`) increase GPU RAM pressure and `webglcontextlost` risk on budget ₹8,000–₹15,000 Android phones.
  - `public/models/bva_whistle.glb` is `1.3 MB` uncompressed (Draco/Meshopt compression can cut it to `~300 KB`).

---

## 3. Animation & Smooth Scrolling Architecture

| Library | Installed Version | Active Import Count | Where Used | Audit Finding |
|---|---|---|---|---|
| **GSAP + ScrollTrigger** | `3.15.1` | 5 files | `src/App.tsx`, `useCinematicRouteAndScroll.ts`, 3D scroll sync | Cleanly synchronizes route fades & scroll triggers. |
| **Motion (`motion/react`)** | `12.23.24` | 10 files | `HomeView.tsx`, `Navbar.tsx`, card reveals, spring timeline progress rail | Powers `whileInView`, `useScroll`, `useSpring`, `AnimatePresence`. |
| **Lenis** | `1.3.27` | 1 file | `src/App.tsx:129-162` | Desktop wheel smoothing only (auto-disabled on touch screens & `/ops`, `/event`, and `prefers-reduced-motion`). |

**Engineering Assessment:** Running GSAP + Motion + Lenis simultaneously adds unnecessary JS parse/execution overhead on mobile devices. Consolidating public animations primarily onto CSS + `motion` (or lazy-loading GSAP/Lenis on desktop only) will improve mobile Total Blocking Time (TBT).

---

## 4. Multilingual Implementation (`mr` / `en` / `hi`)

- **Public Portal:** Complete trilingual dictionary model (`LocalizedText = { mr: string; en: string; hi: string }` in `src/data/dossier/types.ts`) with deterministic fallback (`resolveLocalizedText` in `dossierRules.ts:411`). Language preference persists in `localStorage` (`bva_lang_pref_v2`) and updates `<html lang="...">` + `document.title` dynamically (`App.tsx:107-115`).
- **Membership Registration & Cards:** Supports Marathi, English, and Hindi UI plus preferred card language selection.
- **Admin CRM (`/ops`):** Supports English and Marathi (`App.tsx:562`: `initialLang={currentLang === 'mr' ? 'mr' : 'en'}`).
- **Event Portal (`/event/*`):** Primarily English interface (can be extended to Marathi/Hindi if volunteers require Devanagari labels).
- **Known Multilingual Gap:** Server-side summary PDFs (`src/server/exportGenerator.ts:407`) strip non-ASCII Devanagari characters to `?` (whereas `.xlsx` and UTF-8 BOM `.csv` preserve Marathi/Hindi/Gujarati flawlessly).

---

## 5. Mobile Experience & Responsive Design Audit (320px to 1440px)

### A. Existing Responsive Features (Verified in Source)
| Area | Implemented Responsive Pattern | Source Evidence |
|---|---|---|
| **Navigation** | Dedicated full-screen mobile drawer + 5-item iOS/Android safe-area bottom quick-nav (`MobileBottomNav.tsx`) with direct Membership Card jump. | `Navbar.tsx`, `MobileBottomNav.tsx` |
| **Touch Targets** | Primary buttons, nav actions, and scanner controls generally enforce `min-h-[40px]` to `min-h-[48px]`. | `App.tsx:634`, `HomeView.tsx`, `EventPortalView.tsx:236` |
| **Timeline** | Purpose-built mobile vertical timeline (`data-testid="mobile-vertical-timeline"`) for `< md` viewports; desktop horizontal scroll-rail for `md+`. | `HomeView.tsx:803-826` |
| **Event Portal** | Mobile-first `max-w-lg mx-auto` shell, `100dvh`, `pt-safe pb-safe`, offline network warning banner, `playsInline` rear-camera viewfinder, and photo-upload fallback (`capture="environment"`). | `EventPortalView.tsx`, `EventMobileQrScanner.tsx` |
| **Touch Scroll Safety** | Lenis automatically disabled on `(pointer: coarse)` so native iOS/Android momentum scrolling is never hijacked. | `App.tsx:134-137` |
| **Overflow Guard** | `overflow-x-clip` applied on `HomeView` and `EventPortalView` root containers. | `HomeView.tsx:260`, `EventPortalView.tsx:210` |

### B. Measured Performance & Mobile UX Gaps (Must Fix in Phase 1 Polish)
| Dimension | Current Measured / Inspected State | Target Before / After Recommendation | Exact Component Reference |
|---|---|---|---|
| **Main JS Bundle** | **4.29 MB raw (`1.12 MB` gzip)** — 8×–10× over mobile budget! | **After:** `< 250 kB` raw (`< 80 kB` gzip) initial chunk by `React.lazy()` splitting `BVA3DBackground`, `OperationsCentreView`, `BvaMembershipSection` (`jspdf`/`html2canvas`), and Firebase client. | `src/App.tsx:13-28`, `vite.config.ts` |
| **Static Media (`public/`)** | **87 MB total** (`18 MB` MP4, `9.1 MB` MP4, `8.0 MB` MP4, `5.6 MB` MP4, `4.0 MB` + `3.3 MB` PNGs, `1.3 MB` GLB). | **After:** `< 20 MB` total; convert all PNGs to WebP/AVIF (`< 200 KB`), transcode MP4s with `preload="none"` + GCS/Cloud CDN hosting, Draco-compress GLB (`~300 KB`). | `public/videos/*`, `public/images/verified/*`, `public/models/bva_whistle.glb` |
| **320px–375px Tightness** | 3-column KPI bar (`HomeView.tsx:338`), complex card grids, and `/ops` multi-column tables risk cramped wrapping or horizontal scroll on 320px phones. | **After:** Audit fluid `clamp()` headings, stack dense 3-col micro-grids cleanly below 360px, add card-mode responsive views for `/ops` data tables. | `HomeView.tsx:338-405`, `OpsMasterMembersPanel.tsx`, `NagarsevakDirectory.tsx` |
| **Membership Card Preview & Download** | CR80 card scaled via CSS; `jsPDF` + `html2canvas` download behavior on iOS Safari (Blob vs popup) is **NOT TESTED**. | **After:** Test physical iPhone Safari (iOS 17/18) & Android Chrome downloads, add explicit fallback "Open/Save PDF" sheet if Safari blocks direct download. | `src/components/membership/MembershipCardPreview.tsx` |
| **Admin CRM (`/ops`) Mobile Usability** | Desktop-centric 15-tab dashboard & dense tables; usable on tablets (`768px–1024px`) but tight on `360px–390px` phones. | **After:** Add horizontal scroll cues + collapsible mobile tab switcher & card-row fallback for member lookup on phones. | `src/views/OperationsCentreView.tsx`, `OpsMasterMembersPanel.tsx` |
| **Global Error Handling** | Zero root React `ErrorBoundary` — an uncaught component/WebGL exception white-screens the app. | **After:** Wrap `<App />` in a trilingual `ErrorBoundary` with safe reload & "Return Home" recovery. | `src/App.tsx` |
| **Physical Device QA** | **0** real iOS/Android Lighthouse & field 4G tests executed yet. | **After:** Execute structured Phase 1 device QA matrix across 320px, 360px, 375px, 390px, 412px, 430px, 768px, 1024px, 1440px. | Module 8 QA deliverable |
