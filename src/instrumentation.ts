// Runs once when the server starts. In development, connect to the database up
// front so the "[db] connected" / "[db] not connected" log shows at startup,
// not only after the first request that happens to need the database.
//
// Not in production: serverless instances start often, and an eager connection
// per instance would use up the database's connection limit, even for requests
// that never touch the database. There, the first query connects (and logs).
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NODE_ENV === 'production') return;

  const { getDb } = await import('@/shared/db/data-source');
  // getDb already logs the outcome; a failure here must not stop the server.
  await getDb().catch(() => undefined);
}
