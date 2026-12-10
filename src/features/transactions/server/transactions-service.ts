import { findOrCreateCategory } from '@/features/categories/server/categories-service';
import { getDb } from '@/shared/db/data-source';
import { TABLES } from '@/shared/db/tables';
import type { Budget } from '@/shared/db/entities/Budget';
import type { Transaction } from '@/shared/db/entities/Transaction';
import type {
  TransactionDto,
  TransactionsPage,
} from '@/shared/types/transaction';
import { PAGE_SIZE, type CreateTransactionInput } from '../schemas';

const toDto = (t: Transaction): TransactionDto => ({
  id: t.id,
  type: t.type,
  name: t.name,
  amount: Number(t.amount),
  date: t.date,
  category: t.category?.name ?? null,
  budgetId: t.budgetId,
  budget: t.budget?.goal ?? null,
});

// Keyset pagination over (date DESC, id DESC); cursor is "<date>|<id>".
export async function listTransactions(
  userId: string,
  cursor: string | null,
): Promise<TransactionsPage> {
  const db = await getDb();
  const qb = db
    .getRepository<Transaction>(TABLES.transactions)
    .createQueryBuilder('t')
    .leftJoinAndSelect('t.category', 'c')
    .leftJoinAndSelect('t.budget', 'b')
    .where('t.userId = :userId', { userId })
    .orderBy('t.date', 'DESC')
    .addOrderBy('t.id', 'DESC')
    .take(PAGE_SIZE + 1);

  if (cursor) {
    const [date, id] = cursor.split('|');
    qb.andWhere('(t.date, t.id) < (:date, :id)', { date, id });
  }

  const rows = await qb.getMany();
  const items = rows.slice(0, PAGE_SIZE);
  const last = items.at(-1);
  return {
    items: items.map(toDto),
    nextCursor:
      rows.length > PAGE_SIZE && last ? `${last.date}|${last.id}` : null,
  };
}

/**
 * Creates a transaction; null if the budget it should be attached to is not
 * one of the user's. Only expenses can be attached: budgets limit spending, so
 * a budget on an income is ignored.
 */
export async function createTransaction(
  userId: string,
  input: CreateTransactionInput,
): Promise<TransactionDto | null> {
  const db = await getDb();

  const budgetId = input.type === 'expense' ? input.budgetId : undefined;
  let budget: Budget | null = null;
  if (budgetId) {
    budget = await db
      .getRepository<Budget>(TABLES.budgets)
      .findOneBy({ id: budgetId, userId });
    if (!budget) return null;
  }

  const category = input.category
    ? await findOrCreateCategory(userId, input.category)
    : null;
  const saved = await db.getRepository<Transaction>(TABLES.transactions).save({
    userId,
    categoryId: category?.id ?? null,
    budgetId: budget?.id ?? null,
    type: input.type,
    name: input.name,
    amount: input.amount.toFixed(2),
    date: input.date,
  });
  return toDto({ ...saved, category, budget });
}

export type UpdateTransactionResult =
  | { ok: true; transaction: TransactionDto }
  | { ok: false; reason: 'transaction' | 'budget' };

/**
 * Replaces the fields of one of the user's own transactions, with the same
 * rules as creating one: a budget only on an expense, and only the user's own.
 */
export async function updateTransaction(
  userId: string,
  id: string,
  input: CreateTransactionInput,
): Promise<UpdateTransactionResult> {
  const db = await getDb();

  const budgetId = input.type === 'expense' ? input.budgetId : undefined;
  let budget: Budget | null = null;
  if (budgetId) {
    budget = await db
      .getRepository<Budget>(TABLES.budgets)
      .findOneBy({ id: budgetId, userId });
    if (!budget) return { ok: false, reason: 'budget' };
  }

  const repo = db.getRepository<Transaction>(TABLES.transactions);
  // Check first, so a missing transaction does not create a category.
  if (!(await repo.existsBy({ id, userId }))) {
    return { ok: false, reason: 'transaction' };
  }

  const category = input.category
    ? await findOrCreateCategory(userId, input.category)
    : null;
  const fields = {
    categoryId: category?.id ?? null,
    budgetId: budget?.id ?? null,
    type: input.type,
    name: input.name,
    amount: input.amount.toFixed(2),
    date: input.date,
  };
  const result = await repo.update({ id, userId }, fields);
  if (!result.affected) return { ok: false, reason: 'transaction' };

  return {
    ok: true,
    transaction: toDto({
      id,
      userId,
      ...fields,
      category,
      budget,
    } as Transaction),
  };
}

/** Deletes one of the user's own transactions; false if it does not exist. */
export async function deleteTransaction(userId: string, id: string) {
  const db = await getDb();
  const result = await db
    .getRepository<Transaction>(TABLES.transactions)
    .delete({ id, userId });
  return (result.affected ?? 0) > 0;
}
