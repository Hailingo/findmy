import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Lets a transaction be attached to a budget (`transactions.budgetId`).
 *
 * Idempotent on purpose: development databases get the column from
 * `synchronize` and some production databases got it by hand, so running this
 * on top must change nothing. `IF EXISTS` on the table keeps a brand-new
 * database (created from the current entities, which already include the
 * column) from failing.
 */
export class AddTransactionBudgetId implements MigrationInterface {
  // Explicit name: TypeORM reads the timestamp from the end of it, and
  // production builds minify class names, which would break `constructor.name`.
  name = 'AddTransactionBudgetId1796166781000';

  async up(queryRunner: QueryRunner) {
    await queryRunner.query(
      `ALTER TABLE IF EXISTS "transactions"
         ADD COLUMN IF NOT EXISTS "budgetId" uuid
         REFERENCES "budgets" ("id") ON DELETE SET NULL`,
    );
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.query(
      `ALTER TABLE IF EXISTS "transactions" DROP COLUMN IF EXISTS "budgetId"`,
    );
  }
}
