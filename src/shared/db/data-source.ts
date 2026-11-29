import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './entities/User';

const globalForDb = globalThis as unknown as { dataSource?: DataSource };

export const dataSource =
  globalForDb.dataSource ??
  new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    entities: [User],
    synchronize: process.env.NODE_ENV !== 'production',
  });

globalForDb.dataSource = dataSource;

export async function getDb() {
  if (!dataSource.isInitialized) await dataSource.initialize();
  return dataSource;
}
