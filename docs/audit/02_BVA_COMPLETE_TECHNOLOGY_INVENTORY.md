# 02 — BVA Complete Technology Inventory & Dependency Audit

**Audit Basis:** Direct inspection of `package.json`, `bun audit`, `Dockerfile`, `tsconfig.json`, `vite.config.ts`, `vercel.json`, live PostgreSQL catalog (`SELECT version()`), and codebase import scans across all 221 source files.

---

## 1. Platform & Runtime Stack Summary

| Layer | Technology | Verified Installed / Runtime Version | Purpose | Maint. Status | Upgrade / Replacement Verdict |
|-------|------------|--------------------------------------|---------|---------------|-------------------------------|
| **Language** | TypeScript | `7.0.2` (dev) / Node 22 LTS runtime | Full-stack static typing | Active | **Keep**, enable `"strict": true` in `tsconfig.json`. |
| **Runtime (Container)** | Node.js | `node:22-bookworm-slim` (`Dockerfile`) | Cloud Run API server | Active LTS | **Keep**, replace runtime `tsx` with pre-compiled JS bundle + `npm ci`. |
| **Frontend Framework** | React + React DOM | `19.3.1` | SPA UI architecture | Active | **Keep**, add root React `ErrorBoundary` and route-level lazy loading. |
| **Build Tool** | Vite | `8.3.5` | Dev server & production bundler | Active | **Keep**, configure `manualChunks` & lazy split Three.js/Ops/jsPDF. |
| **Styling** | Tailwind CSS | `4.x` (`@tailwindcss/vite`) | Utility-first styling | Active | **Keep** (`179 kB` raw / `26.5 kB` gzip CSS). |
| **3D Engine** | `three`, `@react-three/fiber`, `@react-three/drei` | `0.187.0`, `9.8.2`, `10.7.9` | 3D BVA Whistle hero canvas | Active | **Lazy-load & fallback** on low-end mobile; contributes heavily to `4.29 MB` JS chunk. |
| **Animations** | `gsap`, `lenis`, `motion` | `3.15.1`, `1.3.27`, `12.43.0` | Scroll & UI transitions | Active | **Consolidate** (3 overlapping animation libraries bloat bundle & mobile CPU). |
| **Backend Web Server** | Express | `4.22.3` | REST API routing & middleware | Active (v5 out) | **Keep** for stability; add Helmet/CSP headers & distributed rate limiter. |
| **ORM & Migrations** | `drizzle-orm`, `drizzle-kit` | `0.45.4`, `0.31.11` | Type-safe SQL & schema | Active | **Keep**, switch from `db:push` to versioned SQL migration files (`drizzle-kit migrate`). |
| **Database Driver** | `pg` | `8.23.1` | PostgreSQL connection pooling | Active | **Keep**, remove `rejectUnauthorized: false` for TCP; pair with PgBouncer. |
| **Primary Database** | Google Cloud SQL PostgreSQL | **PostgreSQL 18.6** (verified live) | Authoritative transactional DB | Active | **Upgrade tier** (current ~1 GB RAM / 50 conns is dev-only) & offload photos to GCS. |
| **Secondary/Legacy DB** | Neon PostgreSQL | **UNKNOWN** (live Vercel still connected) | Legacy Vercel DB | Active | **Retire** after Cloud Run cutover & record verification. |
| **Local SQLite Driver** | `better-sqlite3` | `13.2.0` | Legacy local dev fallback | Active | **Remove** from production dependencies to shrink container & native build footprint. |
| **Identity / Auth SDK** | `firebase`, `firebase-admin` | `13.4.0`, `13.10.0` | Optional citizen auth / ID tokens | Active | **Audit & prune**: `firebase` pulls `@grpc/grpc-js` (CVE); keep minimal modular imports only if used. |
| **AI SDK (UNUSED)** | `@google/genai` | `2.32.0` | **UNUSED in codebase** | Active | **REMOVE IMMEDIATELY** — unused dependency introducing High CVE (`ws@8.22.0`) and Moderate CVE (`uuid@9.0.1`). |
| **PDF & Card Export** | `jspdf`, `html2canvas`, `qrcode` | `4.2.1`, `1.4.1`, `1.5.4` | ID-1 (`85.60×53.98 mm`) card export | Active | **Keep** (lazy-loaded); consider server-side or pure Canvas/SVG rendering to avoid `html2canvas` mobile quirks. |
| **QR Scanning** | `jsqr` | `1.4.0` | Camera frame QR decoding | **Unmaintained** (last update 2021) | **Replace/Augment** with native `BarcodeDetector` API + modern WASM fallback (`zxing-wasm` / `qr-scanner`) for faster mobile scanning. |
| **Frontend Hosting** | Vercel | Pro/Hobby (**UNKNOWN**) | Static SPA & `/api/*` proxy | Active | **Keep for SPA**, reduce `public/` media (87 MB -> CDN/GCS) to prevent egress overages. |
| **Backend Hosting** | Google Cloud Run | **NOT YET DEPLOYED** | Unified API container | Active | **Deploy** with min-instances, Secret Manager, VPC/Cloud SQL Unix socket. |

---

## 2. Automated Dependency Vulnerability Scan (`bun audit`)

Executed read-only `bun audit v1.4.4` against the workspace lockfile. **Result: 6 vulnerabilities (1 Critical, 2 High, 2 Moderate, 1 Low).**

| Severity | Package & Installed Version | Advisory ID | Dependency Path | Real-World Exploitability in BVA | Recommended Fix |
|----------|-----------------------------|-------------|-----------------|----------------------------------|-----------------|
| **CRITICAL** | `cross-spawn@7.0.6` | `GHSA-ghv9-86vm-4v8m` | `@react-three/drei > cross-env > cross-spawn` | **Low in Linux prod** (Windows batch-file command injection); **High on Windows dev machines**. | Update `@react-three/drei` / add package override `cross-spawn >= 7.1.0`. |
| **HIGH** | `ws@8.22.0` | `GHSA-37g9-w4hg-h9qr` | `@google/genai > ws` | **Unused package**, but adds unnecessary attack surface (`>=8.0.0 <8.23.0` unbounded pong DoS). | **Uninstall `@google/genai`** (0 usages in codebase). |
| **HIGH** | `@grpc/grpc-js@1.9.16` | `GHSA-m9gg-hp2v-232j` | `firebase > @firebase/firestore-compat > @firebase/firestore > @grpc/grpc-js` | **Medium** if Firestore compat is ever initialized (`<1.13.6` `getAuthContext` unauthorized cert bug). | Upgrade `firebase` / override `@grpc/grpc-js >= 1.13.6` or drop unused Firestore compat imports. |
| **MODERATE** | `esbuild@0.18.20` | `GHSA-67mh-4wv8-2f99` | `drizzle-kit > esbuild` | **Dev-only** (dev server cross-origin read `<=0.24.2`); not exposed in production container. | Upgrade `drizzle-kit` / ensure dev server never binds publicly. |
| **MODERATE** | `uuid@9.0.1` | `GHSA-w5hq-g745-h8pq` | `firebase-admin > google-auth-library > gcp-metadata > gaxios > uuid` & `@google/genai` | **Low** (buffer bounds check `<11.1.1` when `buf` arg provided). | Remove `@google/genai`; track `firebase-admin` / `gaxios` update. |
| **LOW** | `@grpc/grpc-js@1.9.16` | `GHSA-f596-whhp-79r4` | Same as above | **Low** (error message disclosure in gRPC status `<1.13.6`). | Resolved together with `@grpc/grpc-js >= 1.13.6`. |

---

## 3. Build, Tooling & Quality Hygiene Findings

1. **TypeScript Strict Mode Disabled (`tsconfig.json`):** `"strict": true` is NOT enabled, allowing implicit `any`, unchecked nulls, and silent type mismatches in production API routes.
2. **Non-Reproducible Container Builds (`Dockerfile:10-12`):** Copies only `package.json` (omits `package-lock.json`) and runs `npm install --omit=dev`, meaning two builds on different days can install different minor/patch versions. Also installs `tsx@4.21.0` at runtime instead of compiling TypeScript during a multi-stage Docker build.
3. **Vite 8 `__dirname` Warning:** `vite.config.ts:19:27` uses CommonJS `__dirname` inside ESM config.
4. **Unit Test Baseline:** Running `npx tsx --test src/server/*.test.ts src/utils/*.test.ts` executed **130 tests: 129 passed, 1 failed** (pre-existing regression that must be resolved and gated in CI).
5. **Missing CI/CD:** `.github/workflows` does not exist. There are no automated pull-request checks for TypeScript, ESLint, unit tests, `npm audit`, or migration dry-runs.

---

## 4. Cost Contribution by Technology Choice

- **Highest future cost driver:** Storing Base64 photos in **Cloud SQL PostgreSQL** instead of **Google Cloud Storage** (5×–10× more expensive per GB, plus SSD IOPS and automated backup storage multiplication).
- **Second highest hidden cost driver:** Hosting **87 MB** of unoptimized MP4 videos and 4 MB PNGs inside Vercel `public/` + a **4.29 MB** main JS bundle -> rapid Vercel bandwidth overages ($0.15/GB beyond 1 TB Pro allowance) during campaign spikes.
- **Lowest cost / highest value components:** Express + Drizzle + PostgreSQL 18 + Cloud Run (scale-to-demand) + GCS + Cloudflare Turnstile (free tier covers millions of validations).
