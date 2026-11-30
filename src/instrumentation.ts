// Runs once when the server starts: connect to the database up front so the
// "[db] connected" / "[db] not connected" log shows at startup, not only after
// the first request that happens to need the database.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { getDb } = await import('@/shared/db/data-source');
  // getDb already logs the outcome; a failure here must not stop the server.
  await getDb().catch(() => undefined);
}
