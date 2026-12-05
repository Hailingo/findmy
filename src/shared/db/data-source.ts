import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { describeError } from './describe-error';
import { schemaOptions } from './options';

// NOTE: look entities up by table name (`getRepository<User>(TABLES.users)`),
// never by class or class name; see `tables.ts` for why.
const globalForDb = globalThis as unknown as {
  dataSource?: DataSource;
  dbReady?: Promise<DataSource>;
};

const isProduction = process.env.NODE_ENV === 'production';

export const dataSource =
  globalForDb.dataSource ??
  new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    ...schemaOptions,
    // Development follows the entities directly; production never alters the
    // schema from the entities and applies the migrations instead, once per
    // database (TypeORM records them in its `migrations` table).
    synchronize: !isProduction,
    migrationsRun: isProduction,
    // Hosted databases cap connections per user (a few on small plans). Each
    // serverless instance keeps its own pool, so keep it tiny in production;
    // raise it with DB_POOL_MAX if the plan allows.
    extra: {
      max: Number(process.env.DB_POOL_MAX) || (isProduction ? 1 : 10),
      // Production also closes a connection as soon as it has been used. A
      // suspended serverless instance cannot run the pool's idle timer, so a
      // kept connection would stay open and count against the limit. The price
      // is a new connection per query.
      ...(isProduction && { maxUses: 1 }),
    },
  });

globalForDb.dataSource = dataSource;

export async function getDb() {
  if (!process.env.DATABASE_URL) {
    const message =
      'DATABASE_URL is not set. Copy .env.example to .env and restart the dev server.';
    console.error(`[db] not connected: ${message}`);
    throw new Error(message);
  }
  // Everyone waits for the same attempt (parallel requests, such as the page
  // firing several at once, must not each open their own pool). The
  // `isInitialized` flag alone is not "ready": TypeORM sets it before the
  // entity metadata is built, so an early return could hand out a half-ready
  // connection.
  globalForDb.dbReady ??= dataSource.isInitialized
    ? Promise.resolve(dataSource)
    : dataSource
        .initialize()
        .then(() => {
          console.log('[db] connected');
          return dataSource;
        })
        .catch((error: Error) => {
          globalForDb.dbReady = undefined; // let the next request retry
          console.error('[db] not connected:', describeError(error));
          throw error;
        });
  return globalForDb.dbReady;
}
