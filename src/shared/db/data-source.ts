import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Budget } from './entities/Budget';
import { Category } from './entities/Category';
import { Session } from './entities/Session';
import { Transaction } from './entities/Transaction';
import { User } from './entities/User';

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
    entities: [User, Session, Category, Transaction, Budget],
    synchronize: !isProduction,
    // Hosted databases cap connections per user (a few on small plans). Each
    // serverless instance keeps its own pool, so keep it tiny in production;
    // raise it with DB_POOL_MAX if the plan allows.
    extra: { max: Number(process.env.DB_POOL_MAX) || (isProduction ? 1 : 10) },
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
          console.error('[db] not connected:', error.message);
          throw error;
        });
  return globalForDb.dbReady;
}
