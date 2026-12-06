import 'dotenv/config';
import { createVercelApiApp } from '../src/server/vercelApiApp.ts';

/**
 * Vercel Serverless API Entrypoint (`/api/*`).
 *
 * - Default mode (Vercel separate database): connects directly to Vercel's configured
 *   PostgreSQL / Neon database (`DATABASE_URL` / `POSTGRES_URL`) with zero SQLite dependency.
 * - Optional unified mode: if `CLOUD_RUN_API_URL` is configured in Vercel Environment Variables,
 *   transparently proxies `/api/*` to the shared Google Cloud Run API instead.
 */
const app = createVercelApiApp();

export default app;
