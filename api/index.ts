import 'dotenv/config';
import express from 'express';
import { createVercelCloudRunProxyHandler } from '../src/server/cloudRunSecurity.ts';

/**
 * Vercel Serverless API Proxy Entrypoint (`/api/*`).
 *
 * All production API traffic from Vercel (`https://bahujan-vikas-aghadi.vercel.app/api/*`)
 * is transparently forwarded over HTTPS to the shared Google Cloud Run API (`CLOUD_RUN_API_URL`),
 * which connects securely via Unix socket to the ONE original Google Cloud SQL PostgreSQL database.
 *
 * IMPORTANT: This Vercel entrypoint deliberately NEVER initializes a Neon or local Postgres pool
 * so no production API route can accidentally read from or write to Neon.
 */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

app.all('/api/*', createVercelCloudRunProxyHandler());

app.use((_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(404).json({
    code: 'NOT_FOUND',
    message: 'API endpoint not found.'
  });
});

export default app;
