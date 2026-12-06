# 08 — BVA Cloud Hosting, Architecture Comparison & Cost Analysis

**Transparency Notice:** All figures below are **evidence-based engineering estimates** modeled on published Google Cloud (`asia-south1` Mumbai) and Vercel pricing as of 2026 (`$1 USD ≈ ₹84 INR`). Actual current billing for the existing GCP/Vercel accounts is **UNKNOWN** (inaccessible from sandbox). **Infrastructure cloud bills are strictly separated from developer/agency maintenance retainers (AMC).**

---

## 1. Architecture Options Evaluated

| Architecture | Description | Best Fit Scale | Pros | Cons |
|--------------|-------------|----------------|------|------|
| **Arch A — Current Split/Dev Setup** | Vercel Hobby/Pro + Cloud SQL Micro (~1 GB, 50 conns) + Base64 photos in PG + No Redis/CDN | **Demo / < 5,000 members only** | Lowest idle cost | Fails at ~50 concurrent users; Base64 photos explode cost & kill restore speed. |
| **Arch B — Lean Unified Production (Recommended Stage 1–2)** | Vercel Pro + Cloud Run (1–5 inst) + Cloud SQL Enterprise (2–4 vCPU, 8–16 GB RAM, Regional HA) + PgBouncer + **Private GCS Photos** + Upstash/Memorystore Redis + Turnstile | **10,000 to 5,00,000 (5L) members** | True HA, fast recovery, low photo cost, easy ops | Needs read replica + Cloud Armor tuning before 10L–35L spikes. |
| **Arch C — High-Scale Enterprise GCP (Recommended for 35 Lakh)** | Vercel Pro (SPA) + **Direct Cloud Run Custom Domain (`api.bva.org.in`) + Cloud Armor WAF** + Cloud SQL Enterprise/Plus (8–16 vCPU, 32–64 GB RAM, Regional HA + 1 Read Replica + Managed Pooler) + **Private GCS + Cloud CDN for public media** + Memorystore Redis HA | **10,00,000 to 50,00,000 (35L+) members** | Eliminates Vercel proxy hop & media egress overages; handles 100k campaign spikes & 500 scanners | Higher monthly baseline; requires cloud SRE governance. |
| **Arch D — Self-Managed VPS / Bare Metal (e.g., Hetzner/DO/GCE VM)** | Single/clustered Linux VMs running Docker + self-managed Postgres + MinIO | Budget-constrained teams with dedicated 24×7 Linux DBA | 40%–60% lower raw compute cost | **HIGH OPERATIONAL RISK:** Manual HA failover, manual PITR backups, patching, DDoS exposure — **NOT recommended** for 35L citizen PII without a full-time SRE team. |

---

## 2. Evidence-Based Monthly & Annual Infrastructure Cost Forecasts

*(Assumes photos migrated to private GCS at ~150 KB realistic smartphone JPEG average. Exchange rate: `1 USD = ₹84 INR`.)*

### A. Steady-State Monthly Cloud Infrastructure Cost (Recommended Architectures B & C)

| Member Scale | Recommended Arch | Cloud SQL (HA + SSD + Backups) | Cloud Run + Load Balancer / Cloud Armor | GCS Photos + Public Media CDN | Redis + Logging + Secret Mgr | Vercel Pro | **Total Monthly (USD)** | **Total Monthly (INR)** | **Annual (INR)** |
|--------------|------------------|--------------------------------|-----------------------------------------|-------------------------------|------------------------------|------------|-------------------------|-------------------------|------------------|
| **Today / Pilot (< 5k)** | Arch A (Dev) / Min Safe B | $15–$120 | $5–$25 | $1–$5 | $0–$15 | $0–$20 | **$21–$185** | **₹1,800–₹15,500** | ₹21.6k–₹1.86L |
| **10,000** | Arch B (2 vCPU / 8 GB Zonal/HA) | $110–$210 | $20–$40 | $5–$10 | $15–$30 | $20 | **$170–$310** | **₹14,300–₹26,000** | ₹1.7L–₹3.1L |
| **1,00,000 (1L)** | Arch B (2–4 vCPU / 8–16 GB HA) | $210–$380 | $35–$75 | $10–$25 | $25–$50 | $20 | **$300–$550** | **₹25,200–₹46,200** | ₹3.0L–₹5.5L |
| **5,00,000 (5L)** | Arch B+ (4 vCPU / 16 GB HA) | $380–$550 | $75–$150 | $25–$60 | $50–$90 | $20 | **$550–$870** | **₹46,200–₹73,100** | ₹5.5L–₹8.8L |
| **10,00,000 (10L)** | Arch C (8 vCPU / 32 GB HA) | $650–$950 | $140–$280 | $50–$120 | $70–$120 | $20 | **$930–$1,490** | **₹78,100–₹1,25,200** | ₹9.4L–₹15.0L |
| **35,00,000 (35L) Baseline** | **Arch C (8–16 vCPU / 32–64 GB HA + Replica)** | **$1,050–$1,850** | **$220–$450** | **$120–$260** | **$90–$180** | **$20** | **$1,500–$2,760** | **₹1,26,000–₹2,31,800** | **₹15.1L–₹27.8L** |
| **35L Campaign Spike Month** | **Arch C (Burst Autoscale + Heavy Egress)** | **$1,600–$2,500** | **$600–$1,400** | **$350–$850** | **$180–$350** | **$50–$200** | **$2,780–$5,300** | **₹2,33,500–₹4,45,200** | *(per spike month)* |

### B. Cost Penalty of NOT Migrating Photos Out of PostgreSQL (35 Lakh Members)
- **In Private GCS (525 GB @ 150 KB avg):** ~**$11–$15/month** storage (+ CDN/egress on demand).
- **Inside Cloud SQL PostgreSQL Base64 (735 GB × HA 2× + 14 backups + SSD IOPS):** ~**$900–$2,400/month EXTRA** just for storing Base64 image text inside relational SSD + backups — costing **₹9L–₹24L/year in wasted database spend**!

---

## 3. Exact Google Cloud Pricing Calculator Parameters (35L Production Estimate)

To validate pricing directly with the client in the **Google Cloud Pricing Calculator**:
- **Region:** `asia-south1` (Mumbai — lowest latency for Vasai-Virar / Maharashtra & Indian data residency).
- **Cloud SQL for PostgreSQL (Enterprise):** `db-custom-8-32768` (8 vCPU, 32 GB RAM), **Regional High Availability (HA)** enabled, **250 GB SSD**, Automated Backups (`250 GB`), plus **1 Read Replica** (`db-custom-4-16384`, Zonal) for `/ops` analytics & exports.
- **Cloud Run:** `asia-south1`, 2 vCPU / 2 GB RAM, `min-instances = 2`, `max-instances = 30`, estimated `30M–80M` requests/month.
- **Cloud Storage (GCS):** `asia-south1` Standard, `600 GB` stored (35L photos + public videos), `1–3 TB/mo` Cloud CDN egress.
- **Memorystore for Redis:** Basic/Standard M1 (`1 GB`, `asia-south1`).
- **Cloud Armor Standard + External HTTP(S) Load Balancer:** 1 policy, 10–15 WAF/rate-limit rules.
- **Secret Manager + Cloud Monitoring + Cloud Logging:** ~`10` active secrets, `50–150 GB/mo` logs.

---

## 4. Top 5 Hidden Cost Traps (Must Disclose to Client)

1. **Vercel Bandwidth Overages (`$0.15/GB` over 1 TB Pro cap):** Serving the current **87 MB** of unoptimized MP4 videos/PNGs + **4.29 MB** JS bundle to 1,00,000 visitors consumes **1–3+ TB** in days -> unexpected `$300–$1,000+` bill. **Fix:** Move videos/images to GCS + Cloud CDN and code-split JS.
2. **Base64 Photos Inside Cloud SQL:** Multiplies SSD storage, HA replication, and backup costs by 10×–50×.
3. **Unthrottled Bot Floods:** Without Turnstile/Cloud Armor, a single automated script can register 1,00,000 fake records overnight, spiking Cloud Run CPU, Cloud SQL IOPS, and storage.
4. **Verbose Cloud Logging Ingestion:** Logging full HTTP payloads or noisy per-scan debug logs at 35L scale can add `$100–$400/mo`.
5. **NAT / Cross-Region Egress:** Always keep Cloud Run, Cloud SQL, GCS, and Redis in the **exact same region (`asia-south1`)** to avoid cross-region data transfer fees.

---

## 5. Separate Developer / Agency Maintenance Retainer (AMC — Distinct from Cloud Bills)

*Never bundle variable cloud usage bills into a fixed developer fee. Bill GCP/Vercel directly to the client's credit card/billing account with budget alerts, and charge a separate technical AMC:*
- **Pilot / Small Scale (< 1L members):** ₹20,000–₹40,000/month (security patches, backup checks, uptime monitoring, minor fixes).
- **Growth Scale (1L–10L members):** ₹50,000–₹1,00,000/month (DB tuning, monthly DR restore drills, event readiness support, SLA response).
- **High-Scale Enterprise (10L–35L members):** ₹1,25,000–₹2,50,000/month (dedicated SRE/DBA oversight, pre-rally load testing, 24×7 campaign war-room support, security audits).
