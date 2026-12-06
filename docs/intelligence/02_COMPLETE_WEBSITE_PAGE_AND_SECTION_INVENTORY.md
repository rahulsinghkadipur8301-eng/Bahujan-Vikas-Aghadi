# 02 — Complete Website Page and Section Inventory

> **Scope & Verification Rule:** Every public route, standalone portal route, and homepage section listed below was verified directly from `src/App.tsx`, `src/utils/dossierRules.ts`, `src/views/*.tsx`, `src/components/Navbar.tsx`, and `src/components/Footer.tsx`. No hypothetical or unimplemented pages are included. All standalone commercial value figures below represent **illustrative standalone replacement values** (whereas bundled Phase 1 pricing is reconciled strictly in Reports `12` and `13`).

---

## 1. Master Route Map (16 Top-Level Routes)

| # | Route ID (`RouteId`) | Canonical URL / Hash | View Component | Access Tier |
|---|---|---|---|---|
| 1 | `home` | `/` or `/#home` (plus 13 section anchors) | `src/views/HomeView.tsx` | Public |
| 2 | `about` | `/#about` (`identity`, `timeline`) | `src/views/AboutHistoryView.tsx` | Public |
| 3 | `leadership` | `/#leadership` (`hitendra-thakur`, `kshitij-thakur`, `rajesh-patil`) | `src/views/LeadershipOrgView.tsx` | Public |
| 4 | `organisation` | `/#organisation` | `src/views/LeadershipOrgView.tsx` (`mode="organisation"`) | Public |
| 5 | `jansampark-karyalay` | `/jansampark-karyalay` | `src/views/JansamparkKaryalayView.tsx` | Public |
| 6 | `work` | `/#work` (`sports`, `education`, etc.) | `src/views/WorkView.tsx` | Public |
| 7 | `development` | `/#development` (`surya-water-supply`, etc.) | `src/views/DevelopmentView.tsx` | Public |
| 8 | `vision` | `/#vision` | `src/views/VisionView.tsx` | Public |
| 9 | `elections` | `/#elections` (`nagarsevaks`) | `src/views/ElectionsView.tsx` | Public |
| 10 | `news` | `/#news` | `src/views/NewsMediaPubsView.tsx` (`mode="news"`) | Public |
| 11 | `media` | `/#media` | `src/views/NewsMediaPubsView.tsx` (`mode="media"`) | Public |
| 12 | `publications` | `/#publications` | `src/views/NewsMediaPubsView.tsx` (`mode="publications"`) | Public |
| 13 | `explore` | `/explore-vasai-virar` | `src/views/ExploreRegionView.tsx` | Public |
| 14 | `contact` | `/#contact` | `src/views/ContactView.tsx` | Public |
| 15 | `ops` | `/ops/*` (15 internal tabs + `/ops/wards/:wardId`) | `src/views/OperationsCentreView.tsx` | Staff Auth + RBAC + TOTP MFA |
| 16 | `event` | `/event/*` (`login`, `dashboard`, `create`, `:id/edit`, `:id/scan`, `:id/attendance`) | `src/views/EventPortalView.tsx` (lazy) | Isolated Event Organizer Auth |

*Additional URL Aliases Resolved by `parseRouteFromHash` (`src/utils/dossierRules.ts:104-140`):* `#hitendra-thakur`, `#kshitij-thakur`, `#rajesh-patil`, `#sports`, `#kala-krida`, `#education`, `#history`, `#journey`, `#constituencies`, `#heritage`, `#local-info`, `#explore-vasai-virar`, `#tourism`, `#events`, `#legal`, `#offices`, `#karyalay`, `#jansampark`, `#surya`, `#operations`, `#ops-centre`, `#admin`.

---

## 2. Global Chrome & Persistent Shell Sections

### SEC-G01 — Persistent 3D Glass Whistle Background Layer
- **Section ID:** `global-3d-background`
- **Page/Route:** All 14 public routes (excluded on `/ops` and `/event`)
- **Section Name:** Persistent Full-Viewport 3D Glass Whistle Canvas
- **Section Position:** Fixed background canvas (`z-0`) from Hero through Footer
- **What Visitors See:** Subtle translucent 3D BVA Whistle model rotating/gliding smoothly in response to scroll position, framed by golden-navy ambient ribbons and particles.
- **Detailed Feature List:** Custom GLB loader (`bva_whistle.glb`), physical glass shader (`WhistleMaterial.ts`), scroll-linked camera rig (`ScrollCameraController.tsx`), reduced-motion & low-power fallback (`PerformanceFallback.tsx`).
- **Animations and Interactions:** Scroll-driven camera orbit, subtle hover parallax, route-keyed camera transitions.
- **User Actions:** Passive scroll-driven visual immersion.
- **Technologies Used:** Three.js `0.187.0`, `@react-three/fiber` `9.8.2`, GSAP `ScrollTrigger`.
- **Mobile Implementation:** Renders on mobile with simplified geometry/fallback checks; contributes significantly to initial 4.29 MB JS bundle.
- **Languages Supported:** Visual (language-neutral; Marathi 3D typography helper available).
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/models/bva_whistle.glb` (`1.3 MB`), `public/bva_whistle_3d_preview.png`.
- **Practical User Benefit:** Immediate visual recognition of BVA's Whistle (शिट्टी) election symbol.
- **Organizational Benefit:** Differentiates BVA from generic political templates with memorable branded motion.
- **Engineering Complexity:** High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED`.
- **Known Problems:** Eagerly bundled into main JS chunk (`4.29 MB` raw / `1.12 MB` gzip); unverified FPS/thermal behavior on budget Android phones; `bva_whistle.glb` is uncompressed (`1.3 MB`).
- **Recommended Improvements:** Lazy-load Three.js on idle/desktop, Draco-compress GLB to ~300 KB, render static WebP poster on low-memory mobile devices.
- **Estimated Standalone Commercial Value:** ₹45,000 – ₹65,000.
- **Evidence / Source Files:** `src/App.tsx:593`, `src/components/bva3d/BVA3DBackground.tsx`, `WhistleModel.tsx`, `WhistleMaterial.ts`, `ScrollCameraController.tsx`, `PerformanceFallback.tsx`.

### SEC-G02 — Sticky Navigation Header, Scroll Progress & Mobile Bottom Bar
- **Section ID:** `global-navbar-and-mobile-nav`
- **Page/Route:** All 14 public routes
- **Section Name:** Primary Header, Trilingual Switcher, Sub-Page Back Bar & Mobile Quick-Nav
- **Section Position:** Top sticky header + top scroll progress hairline + sub-page return bar + fixed mobile bottom bar (`< md`)
- **What Visitors See:** BVA Emblem, 7-item top menu with dropdowns, live scroll-spy yellow underline, instant `मराठी / ENG / हिंदी` switcher, full-screen mobile drawer with Operations Centre & Event Portal links, and a 5-tab thumb-friendly mobile bottom navigation bar (including direct Membership Card jump).
- **Detailed Feature List:** Live viewport scroll-spy (`detectActiveHomeSection`), exact sub-section return stack (`routeHistory` + `subpage-back-bar`), `localStorage` language persistence (`bva_lang_pref_v2`), keyboard `Escape` dismissal, Google Maps quota warning banner.
- **Animations and Interactions:** `AnimatePresence` mobile drawer transitions, smooth Lenis desktop wheel scrolling, smooth section jumps.
- **User Actions:** Switch language, jump to any homepage section, open sub-pages, navigate back to exact scroll anchor, launch `/ops` or `/event`.
- **Technologies Used:** React, Motion, Lenis, Lucide icons, Tailwind CSS v4.
- **Mobile Implementation:** Dedicated full-screen mobile menu drawer + iOS/Android safe-area bottom quick-nav (`MobileBottomNav.tsx`).
- **Languages Supported:** Marathi (`mr`), English (`en`), Hindi (`hi`).
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/bva_logo.png`, `BvaEmblem.tsx`.
- **Practical User Benefit:** Effortless one-tap access to membership, wards, and leadership in the citizen's preferred language.
- **Organizational Benefit:** Clean information architecture keeps 14+ modules discoverable without overwhelming visitors.
- **Engineering Complexity:** Medium–High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (routing & scroll-spy rules covered by `dossierRules.test.ts`, `motionRules.test.ts`).
- **Known Problems:** Fixed mobile bottom bar requires careful padding audit on 320px screens so footer CTAs are never obscured.
- **Recommended Improvements:** Verify safe-area bottom insets on physical iOS Safari & Android Chrome across 320px–430px viewports.
- **Estimated Standalone Commercial Value:** ₹25,000 – ₹35,000.
- **Evidence / Source Files:** `src/components/Navbar.tsx`, `src/components/ScrollProgress.tsx`, `src/components/MobileBottomNav.tsx`, `src/App.tsx:613-678`, `src/utils/scrollSpyRules.ts`.

### SEC-G03 — Global Portal Footer
- **Section ID:** `global-footer`
- **Page/Route:** All 14 public routes
- **Section Name:** Brand Identity, 8-Link Portal Directory & Authoritative Government Portals Footer
- **Section Position:** Bottom of every public route
- **What Visitors See:** BVA emblem, ECI registration note (`6 March 2007 · Symbol: Whistle`), explicit legal distinction (`distinct from VBA`), 8 key internal navigation buttons, 5 external authoritative portal links (VVCMC, MMRDA Surya, CEO Maharashtra, State Election Commission, Palghar District), and a Back-to-Top button.
- **Detailed Feature List:** 12-column responsive grid, trilingual labels, `target="_blank" rel="noopener noreferrer"` external links, smooth scroll-to-top.
- **Animations and Interactions:** Hover yellow highlight on buttons, smooth scroll-to-top.
- **User Actions:** Navigate to internal sections, visit official government verification portals, scroll to top.
- **Technologies Used:** React, Tailwind CSS, Lucide icons.
- **Mobile Implementation:** Stacks cleanly into 1 column with `pb-24 md:pb-12` clearance for `MobileBottomNav`.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `BvaEmblem.tsx`.
- **Practical User Benefit:** Quick verification links to official municipal/election government websites.
- **Organizational Benefit:** Establishes institutional credibility and factual transparency.
- **Engineering Complexity:** Low.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED`.
- **Known Problems:** Does not yet include formal Privacy Policy / DPDP Data Rights / Terms of Service legal pages (required prior to public enrollment campaign).
- **Recommended Improvements:** Add dedicated Privacy Notice, Data Deletion Request link, and Grievance Officer contact details.
- **Estimated Standalone Commercial Value:** ₹8,000 – ₹12,000.
- **Evidence / Source Files:** `src/components/Footer.tsx`.

---

## 3. Homepage (`/` — `HomeView.tsx`) Sections in Exact Display Order

### SEC-H01 — Gallery-Grade 3-Zone Leadership Hero
- **Section ID:** `home-hero`
- **Page/Route:** `/` (`home`)
- **Section Name:** Hero Banner & Principal Leadership Showcase
- **Section Position:** Section 1 of 12 on Homepage (Above the fold)
- **What Visitors See:** High-contrast civic alabaster & navy/gold hero with BVA identity headline, leadership portraits/visual composition, mandate indicators, and primary CTAs (Become a Member, Explore Work/Leadership).
- **Detailed Feature List:** Responsive multi-zone hero layout, trilingual typography, direct navigation triggers, integration with background 3D whistle.
- **Animations and Interactions:** Motion entrance choreography, CTA hover states, smooth anchor scroll.
- **User Actions:** Jump to membership registration, explore leadership/development, switch languages.
- **Technologies Used:** React, Motion, Tailwind CSS, `heroConfig.ts`.
- **Mobile Implementation:** Responsive stacked layout; requires real-device audit on 320px–375px screens to prevent above-the-fold height bloat.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/hitendra_thakur.png`, `public/kshitij_thakur.png`, `public/rajesh_patil_clean.png`, `public/bva_logo.png`.
- **Practical User Benefit:** Instant clarity on who BVA is, where it operates, and how to join or find civic information.
- **Organizational Benefit:** Strong first impression worthy of a regional civic organization.
- **Engineering Complexity:** Medium–High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`heroConfig.test.ts`).
- **Known Problems:** Hero images are unoptimized PNGs (`1–3 MB` class) impacting mobile LCP.
- **Recommended Improvements:** Convert PNGs to responsive WebP/AVIF with explicit dimensions and `fetchPriority="high"`.
- **Estimated Standalone Commercial Value:** ₹25,000 – ₹40,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:262-264`, `src/components/Hero.tsx`, `src/utils/heroConfig.test.ts`.

### SEC-H02 — About BVA, Golden Emblem KPIs & "Aaple Appa" Video/Portrait Split
- **Section ID:** `home-about`
- **Page/Route:** `/` (`home`)
- **Section Name:** About BVA & Principal Leader Introduction
- **Section Position:** Section 2 of 12 on Homepage
- **What Visitors See:** Two equal-height editorial cards: Left card displays BVA Golden Emblem crest, 3-column KPI bar (`6 Mar 2007` ECI Registration, clickable `71 / 115` 2026 VVCMC Mandate jumping straight to the 70 Nagarsevaks roster, `403 MLD` MMRDA Surya Scheme), `APPA AMCHE` autoplay loop video card, and dual CTAs (`Read Full Party Profile`, `Jansampark Directory`). Right card frames the floating `Aaple Appa` portrait of Hitendra Thakur with animated golden halo.
- **Detailed Feature List:** Interactive mandate jump button (`mandate-71-about-link`), embedded looping MP4 video with mute/unmute controls (`AppaAmcheVideoCard`), animated halo/orbital ring, trilingual copy.
- **Animations and Interactions:** `whileInView` entrance, continuous 60s orbital ring rotation, subtle 5.5s vertical float on portrait, video playback controls.
- **User Actions:** Jump to Nagarsevak roster, toggle video audio/playback, open `/#about` or `/jansampark-karyalay`.
- **Technologies Used:** React, Motion, HTML5 Video, Tailwind CSS.
- **Mobile Implementation:** Stacks cleanly (`grid-cols-1 lg:grid-cols-12`); KPI bar adapts font size down to `min-[375px]`.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/images/verified/bva_golden_emblem_kshitij.png`, `public/images/verified/aaple_appa_political_poster.png`, `public/videos/appa_amche_bva.mp4` (**18 MB**).
- **Practical User Benefit:** Summarizes BVA's civic identity and key facts in 15 seconds.
- **Organizational Benefit:** Connects visual storytelling with direct links to public service offices.
- **Engineering Complexity:** Medium.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED`.
- **Known Problems:** `appa_amche_bva.mp4` is **18 MB** served directly from `public/` — severe mobile data & Vercel bandwidth cost risk.
- **Recommended Improvements:** Transcode video to ~2–3 MB adaptive H.264/WebM with poster image, `preload="none"`, and host on Google Cloud Storage + Cloud CDN.
- **Estimated Standalone Commercial Value:** ₹18,000 – ₹25,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:269-499`, `src/components/media/AppaAmcheVideoCard.tsx`.

### SEC-H03 — Official BVA Video Gallery
- **Section ID:** `home-videos`
- **Page/Route:** `/` (`home`)
- **Section Name:** Official Video Gallery (`BvaVideoGallery`)
- **Section Position:** Section 3 of 12 on Homepage
- **What Visitors See:** Curated showcase of `6` published BVA videos (`BVA_PUBLISHED_VIDEOS`) with category filters/thumbnails and modal/inline playback plus link to full Media archive.
- **Detailed Feature List:** Trilingual video titles/captions, custom playback controls, direct navigation to `/#media`.
- **Animations and Interactions:** Card hover elevations, interactive player triggers.
- **User Actions:** Play/pause videos, browse video showcase, open full Media page.
- **Technologies Used:** React, HTML5 `<video>` / embeds, Motion, Tailwind CSS.
- **Mobile Implementation:** Responsive grid stacking cleanly on small screens.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/videos/leader_hitendra_thakur.mp4` (`5.6 MB`), `leader_kshitij_thakur.mp4` (`8.0 MB`), `leader_rajesh_patil.mp4` (`9.1 MB`), `src/data/dossier/bvaVideos.ts`.
- **Practical User Benefit:** Direct access to leader speeches and civic event coverage without leaving the portal.
- **Organizational Benefit:** Centralizes official video communications under BVA's own domain.
- **Engineering Complexity:** Medium.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`videoAndWhistleRules.test.ts`).
- **Known Problems:** Local MP4 videos total ~40.7 MB across `public/videos/`, risking high Vercel egress bills during traffic spikes.
- **Recommended Improvements:** Offload all MP4 streams to Cloud Storage + Cloud CDN or adaptive HLS streaming.
- **Estimated Standalone Commercial Value:** ₹15,000 – ₹22,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:504-508`, `src/components/media/BvaVideoGallery.tsx`, `src/data/dossier/bvaVideos.ts`.

### SEC-H04 — Principal Leadership Cards & Jansampark HQ Spotlight Band
- **Section ID:** `home-leadership` & `home-organisation`
- **Page/Route:** `/` (`home`)
- **Section Name:** Principal Leadership (3 Leaders) & Jansampark & Organisation Spotlight (1 HQ + 17 Offices)
- **Section Position:** Section 4 of 12 on Homepage
- **What Visitors See:** Three equal-height leader cards (Hitendra Thakur — Vasai, Kshitij Thakur — Nalasopara, Rajesh Patil — Boisar) with studio portrait frames (`LeaderPortraitFrame`), verified metrics, and full-profile links. Directly below sits a golden-navy bordered highlight band for the Virar West Central Head Office (`1 HQ + 17 Offices`), 4 organisation wings, verification count badge, Open Office Map CTA, and direct Google Maps directions button.
- **Detailed Feature List:** Clickable portrait & full-profile links passing leader slug (`#leadership/hitendra-thakur`), verified vs publicly listed office counts computed dynamically from `JANSAMPARK_OFFICES`, live ping badge, direct Google Maps directions link.
- **Animations and Interactions:** Staggered `whileInView` card reveals, hover lift (`-translate-y-1`), animated pulse indicator.
- **User Actions:** Open individual leader dossiers, open interactive Jansampark Office Directory, launch Google Maps directions to Head Office.
- **Technologies Used:** React, Motion, Tailwind CSS, Lucide icons.
- **Mobile Implementation:** 3 leader cards collapse to 1 column on mobile; HQ spotlight uses responsive 3-pill stats and stacked CTAs.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None (curated static dossier files).
- **Assets and Media Used:** Leader portraits in `public/`, `src/data/dossier/leadersDossier.ts`, `jansamparkOffices.ts`, `partyAndHistory.ts`.
- **Practical User Benefit:** Citizens immediately locate their constituency leader and nearest physical Jansampark office.
- **Organizational Benefit:** Bridges online portal visitors directly to ground-level public service offices.
- **Engineering Complexity:** Medium.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED`.
- **Known Problems:** Office records are hardcoded in TypeScript rather than editable via `/ops` CMS.
- **Recommended Improvements:** Keep verified office data synced with BVA administration; optionally add admin editing in Phase 2.
- **Estimated Standalone Commercial Value:** ₹22,000 – ₹32,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:513-755`, `src/components/leadership/LeaderPortraitFrame.tsx`, `src/data/dossier/leadersDossier.ts`.

### SEC-H05 — Historical Milestones Timeline (1990–2026)
- **Section ID:** `home-history`
- **Page/Route:** `/` (`home`)
- **Section Name:** Key Historical Milestones (1990–2026)
- **Section Position:** Section 5 of 12 on Homepage
- **What Visitors See:** Six documented milestones from 1990s grassroots beginnings and 6 March 2007 ECI registration to the 2026 VVCMC 71/115 civic mandate, paired with a scroll-driven golden progress rail on desktop/tablet (`md+`) and a dedicated vertical spine timeline on mobile (`< md`).
- **Detailed Feature List:** `useScroll` + `useSpring` progress rail, interactive year ticks, separate mobile vertical timeline (`mobile-vertical-timeline`) preventing awkward horizontal scrolling, conceptual-illustration labeling, link to full cited timeline (`/#about/timeline`).
- **Animations and Interactions:** Spring-damped scroll progress bar, card hover states, milestone navigation.
- **User Actions:** Scroll through timeline, tap year ticks, open full cited historical dossier.
- **Technologies Used:** React, Motion (`useScroll`, `useSpring`), Tailwind CSS.
- **Mobile Implementation:** Purpose-built mobile vertical timeline with left spine and zero horizontal overflow.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/images/conceptual/timeline_*.jpg` (`4` clearly labeled conceptual illustrations), `src/data/dossier/partyAndHistory.ts`.
- **Practical User Benefit:** Clear chronological understanding of Vasai–Virar's civic evolution.
- **Organizational Benefit:** Transparent, citation-backed institutional record.
- **Engineering Complexity:** Medium.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED`.
- **Known Problems:** Uses conceptual illustrations for older historical eras where archival photographs were unavailable (properly labeled in UI).
- **Recommended Improvements:** Replace conceptual placeholders with verified BVA archival photographs once provided by leadership.
- **Estimated Standalone Commercial Value:** ₹16,000 – ₹24,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:760-950`, `src/data/dossier/partyAndHistory.ts`.

### SEC-H06 — Education, Youth & Kala-Krida Mahotsav Showcase (with 3D Podium)
- **Section ID:** `home-work`
- **Page/Route:** `/` (`home`)
- **Section Name:** Education, Sports & Vasai Kala-Krida Showcase
- **Section Position:** Section 6 of 12 on Homepage
- **What Visitors See:** Tabbed public work categories defaulting to Sports & Kala-Krida, 4 youth telemetry progress metrics (35+ Yrs Kala-Krida, 400m 8-Lane IAAF Track Vision, 8/12 VVCMC Grounds Developed, ₹5K–₹40L Athlete Cash Incentives), tiered athlete incentive visual bars, 3 youth pillars, and the interactive `KshitijPodium3DShowcase` visual module.
- **Detailed Feature List:** Interactive category tabs (`WORK_CATEGORIES`), animated telemetry progress bars, incentive tier chart, 3D/parallax podium showcase, deep-link to `/#work`.
- **Animations and Interactions:** Tab switching, animated bars, interactive 3D/parallax podium card.
- **User Actions:** Switch work categories, inspect municipal sports/education programs, open full Work dossier.
- **Technologies Used:** React, Motion, Three.js / interactive CSS 3D, Tailwind CSS.
- **Mobile Implementation:** Stacks telemetry cards and podium showcase cleanly on narrow viewports.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/images/verified/international_sports_complex_poster.png`, `viva_college_virar.png`, `kshitij_dada_podium_full.png`, `src/data/dossier/workDossier.ts`.
- **Practical User Benefit:** Helps youth and students discover local colleges, municipal grounds, and athlete cash incentive tiers.
- **Organizational Benefit:** Highlights decades of civic education and sports infrastructure work.
- **Engineering Complexity:** Medium–High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`podiumTypographyRules.test.ts`).
- **Known Problems:** Large unoptimized PNG posters (`international_sports_complex_poster.png`, `kshitij_dada_podium_full.png`) increase mobile payload.
- **Recommended Improvements:** Convert PNGs to WebP/AVIF and verify 3D podium touch performance on mid-tier phones.
- **Estimated Standalone Commercial Value:** ₹22,000 – ₹32,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:952-1509`, `src/components/KshitijPodium3DShowcase.tsx`, `src/data/dossier/workDossier.ts`.

### SEC-H07 — Vasai–Virar Development & 403 MLD Surya Water Supply Showcase
- **Section ID:** `home-development`
- **Page/Route:** `/` (`home`)
- **Section Name:** Vasai–Virar Infrastructure & MMRDA Surya Scheme Showcase
- **Section Position:** Section 7 of 12 on Homepage
- **What Visitors See:** Featured flagship card for the **403 MLD MMRDA Surya Regional Water Supply Scheme** (`home-surya-featured-card`) with verified allocation breakdown bar (`VVCMC`, `MBMC`, `En-Route Villages`, mathematically verified by `validateSuryaAllocations`), plus 3 featured regional infrastructure cards with strict `ProjectStatusTag` badges and editorial source attributions.
- **Detailed Feature List:** Allocation percentage bars, verified vs conceptual image labeling, direct deep-links to `/#development/:projectId`, official MMRDA/VVCMC attribution lines.
- **Animations and Interactions:** Scroll reveal animations, hover elevation on project cards.
- **User Actions:** Inspect Surya water allocation metrics, open full 7-project Development dossier.
- **Technologies Used:** React, Motion, Tailwind CSS, `dossierRules.ts`.
- **Mobile Implementation:** Responsive stacked card grid with readable metric bars.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None.
- **Assets and Media Used:** `public/images/verified/surya_aerial_treatment_plant.png` (`4.0 MB`), `surya_regional_water_supply_project.png` (`3.3 MB`), conceptual dev images (`dev_*_concept.jpg`).
- **Practical User Benefit:** Gives residents transparent, sourced facts on regional drinking water and civic infrastructure projects.
- **Organizational Benefit:** Demonstrates verifiable governance deliverables with honest status tags.
- **Engineering Complexity:** Medium.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`dossierRules.test.ts` validates 403 MLD math).
- **Known Problems:** Two Surya PNG images alone total **7.3 MB** — must be compressed to WebP/AVIF (`<300 KB` combined).
- **Recommended Improvements:** Compress PNG assets and lazy-load below-the-fold project thumbnails.
- **Estimated Standalone Commercial Value:** ₹18,000 – ₹28,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:1511-1906`, `src/data/dossier/developmentDossier.ts`, `src/components/common/SourceAttribution.tsx`.

### SEC-H08 — Elections, Whistle 3D Emblem & 70 BVA Nagarsevaks Directory
- **Section ID:** `home-elections` & `nagarsevak-roster`
- **Page/Route:** `/` (`home`)
- **Section Name:** Electoral Mandate History, Interactive 3D Whistle Emblem & Searchable 70-Nagarsevak Roster
- **Section Position:** Section 8 & 9 of 12 on Homepage
- **What Visitors See:** BVA electoral track record charts (`ELECTION_CHART_SERIES`), interactive `Whistle3DCanvas`, and the full searchable/filterable **70 BVA Nagarsevaks (2026 VVCMC)** roster (`NagarsevakDirectory`) allowing citizens to search by ward number, locality, or corporator name.
- **Detailed Feature List:** Seat-share percentage visualization (`computeSeatPercentage`), interactive 3D whistle canvas, instant search/filter across 70 elected Nagarsevaks, ward lookup integration, link to full `/#elections` view.
- **Animations and Interactions:** Interactive 3D whistle rotation, instant client-side roster search/filtering, card/table transitions.
- **User Actions:** Search local ward Nagarsevak, filter by ward/zone, rotate 3D emblem, open Elections view.
- **Technologies Used:** React, Three.js (`Whistle3DCanvas`), Motion, Tailwind CSS, `nagarsevakRules.ts`.
- **Mobile Implementation:** Searchable cards with tap-friendly controls; long 70-item roster benefits from pagination/chunking on mobile.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** None.
- **Database Dependency:** None (`src/data/dossier/nagarsevaks2026.ts`).
- **Assets and Media Used:** 3D whistle geometry (`bvaWhistleGeometry.ts`), `nagarsevaks2026.ts`, `visionAndElections.ts`.
- **Practical User Benefit:** Residents can find their exact ward Nagarsevak in seconds in Marathi, Hindi, or English.
- **Organizational Benefit:** Makes BVA's 70 elected municipal representatives accessible to every household.
- **Engineering Complexity:** Medium–High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`nagarsevakRules.test.ts`, `wardLookupMath.test.ts`).
- **Known Problems:** Multiple WebGL contexts (`BVA3DBackground` + `Whistle3DCanvas`) can strain mobile GPU memory on older phones.
- **Recommended Improvements:** Share a single WebGL context or fall back to static emblem on low-end mobile devices; add explicit mobile pagination/load-more for the 70-card list.
- **Estimated Standalone Commercial Value:** ₹25,000 – ₹38,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:1908-2177`, `src/components/leadership/NagarsevakDirectory.tsx`, `src/components/three/Whistle3DCanvas.tsx`, `src/data/dossier/nagarsevaks2026.ts`.

### SEC-H09 — Digital Membership Registration, Card Preview & QR Verification Hub
- **Section ID:** `bva-membership`
- **Page/Route:** `/` (`home`, direct anchor `/#bva-membership`, plus `?verify=BVA-XXXXX`)
- **Section Name:** Become a BVA Member — Registration, Digital CR80 Card, Download & QR Verification
- **Section Position:** Section 10 of 12 on Homepage
- **What Visitors See:** Complete multi-tab citizen membership hub: (1) Registration form with photo upload, town/locality search, automatic ward suggestions across 19 VVCMC wards, optional referral code validation (`BVA-XXXXX` / `BVA-XXX`), and explicit consent checkbox; (2) Instant ISO ID-1 (`85.60×53.98 mm`) front/back digital card preview with PDF & PNG download; (3) Personal Card Recovery/Unlock (membership number + mobile number); and (4) Public QR Verification Lookup & live camera QR scanner (`BvaQrScannerPanel`).
- **Detailed Feature List:** 100% live PostgreSQL persistence via `/api/memberships/*`, client/server photo validation & EXIF stripping, idempotency keys, CSPRNG `BVA-XXXXX` generation, `scrypt` mobile hashing, HMAC personal access tokens, `jsPDF` + `html2canvas` print-ready card downloads, `BarcodeDetector` + `jsQR` verification scanner.
- **Animations and Interactions:** Interactive form steps, live ward suggestion chips, card flip/preview, instant QR verification badge, live camera viewfinder.
- **User Actions:** Register as a member, upload photo, verify referral code, download PDF/PNG card, unlock existing card, scan/verify any membership QR code.
- **Technologies Used:** React, Express, Drizzle ORM, PostgreSQL, `qrcode`, `jsqr`, `jspdf`, `photoSanitizer.ts`, `membershipRules.ts`.
- **Mobile Implementation:** Responsive stacked form & card preview; real-device PDF/PNG download & camera testing on iOS Safari / Android Chrome is still pending.
- **Languages Supported:** `mr`, `en`, `hi` (plus Gujarati option in member profile preferences).
- **Backend/API Dependency:** All 10 endpoints under `/api/memberships/*`.
- **Database Dependency:** `bva_memberships`, `bva_member_photos`, `bva_wards`, `bva_towns_stations`, `bva_localities`, `bva_locality_aliases`, `bva_ward_locality_relations`, `bva_referral_codes`, `bva_referral_records`, `bva_card_issuances`, `bva_qr_verifications`, `bva_duplicate_cases`.
- **Assets and Media Used:** `public/bva_logo.png`, `public/bva_whistle_mark.png`, dynamic member photo & QR canvas.
- **Practical User Benefit:** Citizens enroll digitally in under 2 minutes and immediately receive a verifiable official-style digital ID card.
- **Organizational Benefit:** Eliminates paper membership forms, handwriting errors, duplicate manual entry, and untracked enrollment sources.
- **Engineering Complexity:** Very High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (covered by `membershipStore.test.ts`, `membershipRules.test.ts`, `membershipQrScanner.test.ts`, `wardSuggestionRules.test.ts`, `sreReliability.test.ts`).
- **Known Problems:** Missing Cloudflare Turnstile bot protection, unsigned QR payload, enumerable 5-char IDs, Base64 photos stored in PostgreSQL, and unauthenticated public photo URL.
- **Recommended Improvements:** Add Turnstile + Redis rate limits, cryptographic QR signatures, private GCS photo storage (Phase 2 for >50K scale), and physical smartphone download QA.
- **Estimated Standalone Commercial Value:** ₹1,65,000 – ₹2,20,000.
- **Evidence / Source Files:** `src/components/membership/BvaMembershipSection.tsx`, `MembershipCardPreview.tsx`, `BvaQrScannerPanel.tsx`, `src/server/membershipApiRouter.ts`, `src/server/postgresMembershipStore.ts`.

### SEC-H10 — Discover Vasai–Virar Interactive Map & 63-Destination Explorer
- **Section ID:** `home-explore`
- **Page/Route:** `/` (`home`) and standalone `/explore-vasai-virar` (`ExploreRegionView.tsx`)
- **Section Name:** Discover Vasai–Virar Interactive Heritage & Civic Map
- **Section Position:** Section 11 of 12 on Homepage (and dedicated full-page route)
- **What Visitors See:** Interactive Google Maps powered explorer featuring **63 curated Vasai–Virar destinations** across **8 categories** (Forts, Beaches, Temples/Churches, Parks, Stations, Civic Landmarks, etc.) with category filtering, synchronized list-to-map selection, photo previews, and Google Maps directions.
- **Detailed Feature List:** `@vis.gl/react-google-maps` interactive pins, synchronized card/map state (`mapSyncRules.ts`), graceful fallback UI when Maps API key/quota is absent (`gmp-quota-exceeded` banner), trilingual destination descriptions.
- **Animations and Interactions:** Map pan/zoom sync, pin hover/focus, filter chips.
- **User Actions:** Filter destinations by category, click map markers or cards, open Google Maps navigation.
- **Technologies Used:** React, `@vis.gl/react-google-maps` `1.10.2`, Tailwind CSS, `destinations.ts`.
- **Mobile Implementation:** Responsive map + scrollable card deck; verify map touch-gesture scrolling vs page scroll lock on mobile.
- **Languages Supported:** `mr`, `en`, `hi`.
- **Backend/API Dependency:** Google Maps JavaScript API (`VITE_GOOGLE_MAPS_API_KEY`).
- **Database Dependency:** None (`src/data/destinations.ts`).
- **Assets and Media Used:** 20+ verified regional photographs in `public/images/verified/` (`vasai_fort.jpg`, `arnala_fort.jpg`, `jivdani_virar.jpg`, `rajodi_beach.jpg`, `sopara_stupa.jpg`, etc.).
- **Practical User Benefit:** Helps residents and visitors discover local heritage, beaches, temples, and civic hubs.
- **Organizational Benefit:** Celebrates local Vasai–Virar cultural identity and regional pride.
- **Engineering Complexity:** Medium–High.
- **Implementation Status:** `IMPLEMENTED / LOCALLY VERIFIED` (`googleMapsConfig.test.ts`, `mapSyncRules.test.ts`).
- **Known Problems:** Requires client-provided production Google Maps API key with HTTP referrer restrictions to avoid demo quota limits.
- **Recommended Improvements:** Configure referrer-locked production Maps key and optimize destination thumbnail sizes.
- **Estimated Standalone Commercial Value:** ₹25,000 – ₹35,000.
- **Evidence / Source Files:** `src/views/HomeView.tsx:2184-2233`, `src/views/ExploreRegionView.tsx`, `src/components/explore/DiscoverVasaiVirarExplorer.tsx`, `src/data/destinations.ts`.

---

## 4. Dedicated Public Sub-Pages (13 Additional Public Routes)

| Section ID | Route | View File | What Visitors See & Key Interactions | Media / Data | Status | Est. Standalone Value |
|---|---|---|---|---|---|---|
| **SEC-P01** | `/#about` (`identity`, `timeline`) | `AboutHistoryView.tsx` | Full party identity dossier, ECI registration facts, legal VBA distinction, expandable 1990–2026 cited timeline with verification tags. | `partyAndHistory.ts`, `timeline_*.jpg` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹15,000 |
| **SEC-P02** | `/#leadership` (`/:leaderId`) | `LeadershipOrgView.tsx` (`mode="leadership"`) | Deep biographical dossiers for Hitendra Thakur, Kshitij Thakur, and Rajesh Patil with legislative record, verified metrics, and embedded leader videos. | `leadersDossier.ts`, 3 leader MP4s | `IMPLEMENTED / LOCALLY VERIFIED` | ₹20,000 |
| **SEC-P03** | `/#organisation` | `LeadershipOrgView.tsx` (`mode="organisation"`) | Organizational wing structure, Virar West Central HQ details, and grassroots constituency coordination overview. | `partyAndHistory.ts`, `jansamparkOffices.ts` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹12,000 |
| **SEC-P04** | `/jansampark-karyalay` | `JansamparkKaryalayView.tsx` | Searchable, zone-filterable (`9` zones) and sortable (`zone`, `A-Z`, `Z-A`) directory of **1 Central HQ + 17 Jansampark Offices** with verification status badges, detail drawer, and Google Maps directions. | `jansamparkOffices.ts`, `filterAndSortOffices` | `IMPLEMENTED / LOCALLY VERIFIED` (`dossierRules.test.ts`) | ₹25,000 |
| **SEC-P05** | `/#work` (`sports`, `education`, etc.) | `WorkView.tsx` | Full Education, Sports, Kala-Krida Mahotsav, and public welfare initiative tabs with metrics and regional institutions. | `workDossier.ts`, verified college/sports posters | `IMPLEMENTED / LOCALLY VERIFIED` | ₹18,000 |
| **SEC-P06** | `/#development` (`/:projectId`) | `DevelopmentView.tsx` | Interactive switcher across **7 regional development projects** (Surya 403 MLD water, roads/flyovers, Achole hospital, civic parks, solar utilities, etc.) with status tags and linked news citations. | `developmentDossier.ts`, verified/conceptual images | `IMPLEMENTED / LOCALLY VERIFIED` | ₹22,000 |
| **SEC-P07** | `/#vision` | `VisionView.tsx` | Filterable future civic proposals by strategic pillar and strict `ProjectStatus` (ring road, reservoirs, underground drainage, health, university, Divyang park). | `visionAndElections.ts`, `vision_*.jpg` | `IMPLEMENTED / LOCALLY VERIFIED` (`dossierRules.test.ts`) | ₹15,000 |
| **SEC-P08** | `/#elections` (`nagarsevaks`) | `ElectionsView.tsx` | Historical Lok Sabha, Vidhan Sabha & VVCMC election results with seat-share visualizations plus embedded 70-Nagarsevak directory tab. | `visionAndElections.ts`, `nagarsevaks2026.ts` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹20,000 |
| **SEC-P09** | `/#news` | `NewsMediaPubsView.tsx` (`mode="news"`) | Searchable newsroom (**8** curated articles) filterable by category, year, and source type with publisher attributions. | `newsMediaLocalities.ts`, `filterDossierNews` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹14,000 |
| **SEC-P10** | `/#media` | `NewsMediaPubsView.tsx` (`mode="media"`) | Photo & video archive (**6** videos + **5** curated media items) filterable by category, year, and person with lightbox modal. | `bvaVideos.ts`, `newsMediaLocalities.ts` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹14,000 |
| **SEC-P11** | `/#publications` | `NewsMediaPubsView.tsx` (`mode="publications"`) | Official publications & public reference records (**6** items) with category metadata and source references. | `newsMediaLocalities.ts` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹10,000 |
| **SEC-P12** | `/explore-vasai-virar` | `ExploreRegionView.tsx` | Dedicated full-page Vasai–Virar tourism, heritage & civic landmark explorer (**63** destinations, **8** categories, Google Maps). | `destinations.ts`, `DiscoverVasaiVirarExplorer` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹25,000 |
| **SEC-P13** | `/#contact` | `ContactView.tsx` | Head office address, public inquiry details, official government portal references, and direct links to Jansampark directory. | `jansamparkOffices.ts` | `IMPLEMENTED / LOCALLY VERIFIED` | ₹10,000 |

*(Note: All 13 public sub-pages support Marathi, English, and Hindi, feature zero backend database dependencies beyond static curated dossiers and optional Google Maps API on `/explore-vasai-virar`, and include the sticky sub-page back bar restoring the visitor's exact previous homepage section and scroll position.)*

---

## 5. Protected Internal Portals (2 Standalone Application Shells)

| Section ID | Route | View Component | Screens / Tabs Included | Auth & DB Dependency | Status |
|---|---|---|---|---|---|
| **SEC-A01** | `/ops/*` | `OperationsCentreView.tsx` | Auth Gate (Login + TOTP MFA + Owner Claim) + **15 CRM Tabs**: `overview`, `records`, `cards`, `wards`, `analytics`, `events`, `qr_history`, `exports`, `representatives`, `referral_codes`, `referrals`, `duplicates`, `support`, `staff_audit`, `health` + Member Profile Drawer + Filter Builder. | `/api/ops/*` (`50` endpoints), 28+ PostgreSQL tables, 7 RBAC roles | `IMPLEMENTED / LOCALLY VERIFIED` (covered in Report `07`) |
| **SEC-E01** | `/event/*` | `EventPortalView.tsx` (lazy) | **6 Mobile-First Screens**: `/event/login`, `/event` (dashboard), `/event/create`, `/event/:id/edit`, `/event/:id/scan` (live camera QR scanner + manual lookup), `/event/:id/attendance` (live totals, history & export). | `/api/event-portal/*` (`11` endpoints), isolated organizer sessions, `bva_events` & attendance tables | `IMPLEMENTED / LOCALLY VERIFIED` (covered in Report `08`) |
