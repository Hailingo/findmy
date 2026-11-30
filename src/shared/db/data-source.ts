import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Category } from './entities/Category';
import { Session } from './entities/Session';
import { Transaction } from './entities/Transaction';
import { User } from './entities/User';

const globalForDb = globalThis as unknown as { dataSource?: DataSource };

export const dataSource =
  globalForDb.dataSource ??
  new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    entities: [User, Session, Category, Transaction],
    synchronize: process.env.NODE_ENV !== 'production',
  });

globalForDb.dataSource = dataSource;

export async function getDb() {
  if (!process.env.DATABASE_URL) {
    const message =
      'DATABASE_URL is not set. Copy .env.example to .env and restart the dev server.';
    console.error(`[db] not connected: ${message}`);
    throw new Error(message);
  }
  if (!dataSource.isInitialized) {
    try {
      await dataSource.initialize();
      console.log('[db] connected');
    } catch (error) {
      console.error('[db] not connected:', (error as Error).message);
      throw error;
    }
  }
  return dataSource;
}
