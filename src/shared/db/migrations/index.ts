import { AddTransactionBudgetId } from './add-transaction-budget-id';

/**
 * Production schema changes, run automatically on connect (see
 * `data-source.ts`). Listed explicitly, not by glob, so they survive bundling.
 * Add a new migration here for every entity change; development databases
 * follow the entities through `synchronize` instead.
 */
export const migrations = [AddTransactionBudgetId];
