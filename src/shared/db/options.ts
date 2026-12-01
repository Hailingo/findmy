import { Budget } from './entities/Budget';
import { Category } from './entities/Category';
import { Session } from './entities/Session';
import { Transaction } from './entities/Transaction';
import { User } from './entities/User';
import { migrations } from './migrations';

/**
 * What the database contains, shared by the app (`data-source.ts`) and the
 * `scripts/db-*.ts` commands so they can never disagree. Everything else
 * (connection, pool, synchronize, migrationsRun) is up to the caller.
 */
export const schemaOptions = {
  entities: [User, Session, Category, Transaction, Budget],
  migrations,
};
