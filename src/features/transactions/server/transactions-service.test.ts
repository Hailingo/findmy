import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  getMany: vi.fn(),
  andWhere: vi.fn(),
  findOrCreateCategory: vi.fn(),
  findBudget: vi.fn(),
  exists: vi.fn(),
  update: vi.fn(),
}));

vi.mock('@/features/categories/server/categories-service', () => ({
  findOrCreateCategory: mocks.findOrCreateCategory,
}));

// A chainable query builder that records the calls we care about.
vi.mock('@/shared/db/data-source', () => {
  const qb: Record<string, unknown> = {};
  for (const method of [
    'leftJoinAndSelect',
    'where',
    'orderBy',
    'addOrderBy',
    'take',
  ]) {
    qb[method] = () => qb;
  }
  qb.andWhere = (...args: unknown[]) => {
    mocks.andWhere(...args);
    return qb;
  };
  qb.getMany = mocks.getMany;

  return {
    getDb: async () => ({
      getRepository: () => ({
        save: mocks.save,
        delete: mocks.remove,
        findOneBy: mocks.findBudget,
        existsBy: mocks.exists,
        update: mocks.update,
        createQueryBuilder: () => qb,
      }),
    }),
  };
});

import { PAGE_SIZE } from '../schemas';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from './transactions-service';

const row = (
  i: number,
  category: { name: string } | null = { name: 'Food' },
) => ({
  id: `id-${i}`,
  type: 'expense',
  name: `item ${i}`,
  amount: '10.50',
  date: '2025-10-06',
  category,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockImplementation(async (v) => ({ id: 'new-id', ...v }));
});

describe('listTransactions', () => {
  it('returns at most one page and a cursor when more rows exist', async () => {
    mocks.getMany.mockResolvedValue(
      Array.from({ length: PAGE_SIZE + 1 }, (_, i) => row(i)),
    );

    const page = await listTransactions('u1', null);

    expect(page.items).toHaveLength(PAGE_SIZE);
    expect(page.nextCursor).toBe(`2025-10-06|id-${PAGE_SIZE - 1}`);
    expect(mocks.andWhere).not.toHaveBeenCalled();
  });

  it('has no cursor on the last page', async () => {
    mocks.getMany.mockResolvedValue([row(1), row(2)]);

    const page = await listTransactions('u1', null);

    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it('continues after the given cursor', async () => {
    mocks.getMany.mockResolvedValue([]);

    await listTransactions('u1', '2025-10-06|id-49');

    expect(mocks.andWhere).toHaveBeenCalledWith(
      '(t.date, t.id) < (:date, :id)',
      { date: '2025-10-06', id: 'id-49' },
    );
  });

  it('converts amounts to numbers and keeps uncategorized as null', async () => {
    mocks.getMany.mockResolvedValue([row(1, null)]);

    const { items } = await listTransactions('u1', null);

    expect(items[0]).toMatchObject({ amount: 10.5, category: null });
  });

  it('shows the attached budget’s goal', async () => {
    mocks.getMany.mockResolvedValue([
      { ...row(1), budgetId: 'b1', budget: { goal: 'Rent' } },
      { ...row(2), budgetId: null, budget: null },
    ]);

    const { items } = await listTransactions('u1', null);

    expect(items[0]).toMatchObject({ budgetId: 'b1', budget: 'Rent' });
    expect(items[1]).toMatchObject({ budgetId: null, budget: null });
  });
});

describe('createTransaction', () => {
  const input = {
    type: 'income' as const,
    name: 'Salary',
    amount: 1000,
    date: '2025-10-01',
  };

  it('links the category, creating it if needed', async () => {
    mocks.findOrCreateCategory.mockResolvedValue({ id: 'c1', name: 'Work' });

    const dto = await createTransaction('u1', { ...input, category: 'Work' });

    expect(mocks.findOrCreateCategory).toHaveBeenCalledWith('u1', 'Work');
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 'c1', amount: '1000.00' }),
    );
    expect(dto?.category).toBe('Work');
  });

  it.each([undefined, ''])(
    'saves without a category when it is %j',
    async (category) => {
      const dto = await createTransaction('u1', { ...input, category });

      expect(mocks.findOrCreateCategory).not.toHaveBeenCalled();
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: null }),
      );
      expect(dto?.category).toBeNull();
    },
  );
});

describe('createTransaction with a budget', () => {
  const BUDGET_ID = '3b3c8c36-f67d-4b0e-aa47-eaefd7b8ed19';
  const expense = {
    type: 'expense' as const,
    name: 'Flat',
    amount: 800,
    date: '2025-10-01',
  };

  it('attaches the expense to one of the user’s budgets', async () => {
    mocks.findBudget.mockResolvedValue({ id: BUDGET_ID, goal: 'Rent' });

    const dto = await createTransaction('u1', {
      ...expense,
      budgetId: BUDGET_ID,
    });

    expect(mocks.findBudget).toHaveBeenCalledWith({
      id: BUDGET_ID,
      userId: 'u1',
    });
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ budgetId: BUDGET_ID }),
    );
    expect(dto).toMatchObject({ budgetId: BUDGET_ID, budget: 'Rent' });
  });

  it('refuses a budget that is not the user’s and saves nothing', async () => {
    mocks.findBudget.mockResolvedValue(null);

    const dto = await createTransaction('u1', {
      ...expense,
      budgetId: BUDGET_ID,
    });

    expect(dto).toBeNull();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('saves without a budget when none is given', async () => {
    const dto = await createTransaction('u1', expense);

    expect(mocks.findBudget).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ budgetId: null }),
    );
    expect(dto).toMatchObject({ budgetId: null, budget: null });
  });

  it('ignores a budget on an income, since budgets limit spending', async () => {
    const dto = await createTransaction('u1', {
      type: 'income',
      name: 'Salary',
      amount: 1000,
      date: '2025-10-01',
      budgetId: BUDGET_ID,
    });

    expect(mocks.findBudget).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ budgetId: null }),
    );
    expect(dto?.budget).toBeNull();
  });
});

describe('deleteTransaction', () => {
  it("only deletes the caller's own transaction", async () => {
    mocks.remove.mockResolvedValue({ affected: 1 });

    expect(await deleteTransaction('u1', 't1')).toBe(true);
    expect(mocks.remove).toHaveBeenCalledWith({ id: 't1', userId: 'u1' });
  });

  it('reports false when nothing matched, e.g. another user’s row', async () => {
    mocks.remove.mockResolvedValue({ affected: 0 });

    expect(await deleteTransaction('u1', 'someone-elses')).toBe(false);
  });
});

describe('updateTransaction', () => {
  const BUDGET_ID = '3b3c8c36-f67d-4b0e-aa47-eaefd7b8ed19';
  const input = {
    type: 'expense' as const,
    name: 'Groceries',
    amount: 42.5,
    date: '2026-12-01',
  };

  beforeEach(() => {
    mocks.exists.mockResolvedValue(true);
    mocks.update.mockResolvedValue({ affected: 1 });
  });

  it('replaces the fields of the caller’s own transaction', async () => {
    mocks.findOrCreateCategory.mockResolvedValue({ id: 'c1', name: 'Food' });
    mocks.findBudget.mockResolvedValue({
      id: BUDGET_ID,
      goal: 'Groceries cap',
    });

    const result = await updateTransaction('u1', 't1', {
      ...input,
      category: 'Food',
      budgetId: BUDGET_ID,
    });

    expect(mocks.update).toHaveBeenCalledWith(
      { id: 't1', userId: 'u1' },
      {
        categoryId: 'c1',
        budgetId: BUDGET_ID,
        type: 'expense',
        name: 'Groceries',
        amount: '42.50',
        date: '2026-12-01',
      },
    );
    expect(result).toEqual({
      ok: true,
      transaction: {
        id: 't1',
        type: 'expense',
        name: 'Groceries',
        amount: 42.5,
        date: '2026-12-01',
        category: 'Food',
        budgetId: BUDGET_ID,
        budget: 'Groceries cap',
      },
    });
  });

  it('can clear the category and the budget', async () => {
    const result = await updateTransaction('u1', 't1', input);

    expect(mocks.update).toHaveBeenCalledWith(
      { id: 't1', userId: 'u1' },
      expect.objectContaining({ categoryId: null, budgetId: null }),
    );
    expect(result.ok && result.transaction).toMatchObject({
      category: null,
      budget: null,
    });
  });

  it('reports a missing transaction, e.g. another user’s', async () => {
    mocks.exists.mockResolvedValue(false);

    expect(await updateTransaction('u1', 'someone-elses', input)).toEqual({
      ok: false,
      reason: 'transaction',
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('does not create a category for a transaction that does not exist', async () => {
    mocks.exists.mockResolvedValue(false);

    await updateTransaction('u1', 'missing', { ...input, category: 'New one' });

    expect(mocks.findOrCreateCategory).not.toHaveBeenCalled();
  });

  it('refuses a budget that is not the user’s and changes nothing', async () => {
    mocks.findBudget.mockResolvedValue(null);

    expect(
      await updateTransaction('u1', 't1', { ...input, budgetId: BUDGET_ID }),
    ).toEqual({ ok: false, reason: 'budget' });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('drops the budget when the transaction becomes an income', async () => {
    const result = await updateTransaction('u1', 't1', {
      ...input,
      type: 'income',
      budgetId: BUDGET_ID,
    });

    expect(mocks.findBudget).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith(
      { id: 't1', userId: 'u1' },
      expect.objectContaining({ type: 'income', budgetId: null }),
    );
    expect(result.ok).toBe(true);
  });
});
