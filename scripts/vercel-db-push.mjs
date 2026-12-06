/**
 * Guarded legacy script.
 *
 * Automatic schema pushes during Vercel builds are permanently disabled so production
 * PostgreSQL schema changes only happen via reviewed, additive SQL migrations
 * (`db/migrations/*.sql`) after taking and verifying a Google Cloud SQL backup.
 */
if (process.env.VERCEL === '1' || process.env.CI === 'true') {
  console.log(
    '[db-push-guard] Automatic schema push is disabled during Vercel/CI builds. Apply reviewed migrations from db/migrations/ against Cloud SQL after taking a verified backup.'
  );
  process.exit(0);
}

console.error(
  '[db-push-guard] Direct schema push via vercel-db-push.mjs is disabled. Take a Cloud SQL backup first and apply reviewed additive SQL files from db/migrations/.'
);
process.exit(1);
