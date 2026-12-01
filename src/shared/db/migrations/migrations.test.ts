import 'reflect-metadata';
import { DataSource, MigrationExecutor, type QueryRunner } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { AddTransactionBudgetId } from './add-transaction-budget-id';
import { migrations } from './index';

const fakeRunner = () => {
  const query = vi.fn().mockResolvedValue(undefined);
  return { query, runner: { query } as unknown as QueryRunner };
};

// Runs TypeORM's own migration loading and name validation, without a
// database: the migration classes are only instantiated when the metadata is
// built, so do that first (an unloaded list would "pass" by being empty).
async function loadMigrations() {
  const dataSource = new DataSource({ type: 'postgres', migrations });
  await (
    dataSource as unknown as { buildMetadatas(): Promise<void> }
  ).buildMetadatas();
  return (
    new MigrationExecutor(dataSource) as unknown as {
      getMigrations(): { name: string }[];
    }
  ).getMigrations();
}

describe('migration list', () => {
  it('passes TypeORM’s own validation of migration names', async () => {
    // A bad name makes TypeORM throw while connecting, taking every request
    // down, so run the real check.
    const loaded = await loadMigrations();

    expect(loaded.length).toBe(migrations.length);
    expect(loaded.map((m) => m.name)).toEqual(
      migrations.map((m) => new m().name),
    );
  });

  it('keeps working when class names are minified', async () => {
    const original = Object.getOwnPropertyDescriptor(
      AddTransactionBudgetId,
      'name',
    );
    Object.defineProperty(AddTransactionBudgetId, 'name', { value: 's' });
    try {
      const loaded = await loadMigrations();
      expect(loaded.map((m) => m.name)).toEqual([
        new AddTransactionBudgetId().name,
      ]);
    } finally {
      Object.defineProperty(AddTransactionBudgetId, 'name', original!);
    }
  });

  it('gives every migration a unique name ending in a timestamp', () => {
    const names = migrations.map((m) => new m().name);

    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/\d{13}$/);
  });
});

describe('AddTransactionBudgetId', () => {
  const normalize = (sql: string) => sql.replace(/\s+/g, ' ').trim();

  it('adds the budget column with a foreign key that detaches on delete', async () => {
    const { query, runner } = fakeRunner();

    await new AddTransactionBudgetId().up(runner);

    expect(normalize(query.mock.calls[0][0])).toBe(
      'ALTER TABLE IF EXISTS "transactions" ADD COLUMN IF NOT EXISTS "budgetId" uuid REFERENCES "budgets" ("id") ON DELETE SET NULL',
    );
  });

  it('is safe to run on a database that already has the column', async () => {
    const { query, runner } = fakeRunner();

    await new AddTransactionBudgetId().up(runner);

    // Existing column or missing table must not fail the migration.
    const sql = normalize(query.mock.calls[0][0]);
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS');
    expect(sql).toContain('ALTER TABLE IF EXISTS');
  });

  it('removes the column again when rolled back', async () => {
    const { query, runner } = fakeRunner();

    await new AddTransactionBudgetId().down(runner);

    expect(normalize(query.mock.calls[0][0])).toBe(
      'ALTER TABLE IF EXISTS "transactions" DROP COLUMN IF EXISTS "budgetId"',
    );
  });
});
