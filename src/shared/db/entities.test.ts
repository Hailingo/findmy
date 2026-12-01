import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { Budget } from './entities/Budget';
import { Category } from './entities/Category';
import { Session } from './entities/Session';
import { Transaction } from './entities/Transaction';
import { User } from './entities/User';
import { TABLES } from './tables';

const entities = [User, Session, Category, Transaction, Budget];

// Regression test: production builds minify class names, which once made every
// lookup by class name ("No metadata for User") fail on the deployed app only.
describe('entity lookup by table name', () => {
  it('finds every entity even when class names are minified', async () => {
    // Rename the classes the way a minifier would.
    entities.forEach((cls, i) =>
      Object.defineProperty(cls, 'name', { value: `m${i}` }),
    );
    const dataSource = new DataSource({ type: 'postgres', entities });
    // Builds the entity metadata without opening a database connection.
    await (
      dataSource as unknown as { buildMetadatas(): Promise<void> }
    ).buildMetadatas();

    for (const table of Object.values(TABLES)) {
      expect(dataSource.getMetadata(table).tableName).toBe(table);
    }
    // The old lookup by class name no longer resolves, which is the bug.
    expect(() => dataSource.getMetadata('User')).toThrow(
      /No metadata for "User"/,
    );
  });

  it('registers one entity per table name', () => {
    expect(entities).toHaveLength(Object.keys(TABLES).length);
  });
});
