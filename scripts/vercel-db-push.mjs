import { spawnSync } from 'node:child_process';

const dbUrl = (
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  ''
).trim();

if (!dbUrl) {
  console.log(
    '[vercel-db-push] No DATABASE_URL / POSTGRES_URL found; skipping schema push. Attach Neon Postgres in Vercel Storage and redeploy to activate live membership.'
  );
  process.exit(0);
}

const MAX_ATTEMPTS = 2;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runPush() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    console.log(`[vercel-db-push] Syncing PostgreSQL schema safely (attempt ${attempt}/${MAX_ATTEMPTS})...`);
    // Deliberately omit --force so drizzle-kit never auto-approves destructive/data-loss statements.
    // Creating missing tables and additive schema updates execute non-interactively with strict=false (default).
    const result = spawnSync(
      'npx',
      ['drizzle-kit', 'push', '--config=src/db/drizzle.config.ts'],
      {
        stdio: ['ignore', 'inherit', 'inherit'],
        env: process.env,
        timeout: 60000,
        shell: process.platform === 'win32'
      }
    );

    if (result.status === 0) {
      console.log('[vercel-db-push] PostgreSQL schema is up to date.');
      process.exit(0);
    }

    if (attempt < MAX_ATTEMPTS) {
      console.warn('[vercel-db-push] Schema push did not succeed (database may be waking from sleep); retrying in 3s...');
      await sleep(3000);
    } else {
      console.error(`[vercel-db-push] Schema push failed with exit code ${result.status ?? 1}.`);
      process.exit(result.status ?? 1);
    }
  }
}

runPush();
