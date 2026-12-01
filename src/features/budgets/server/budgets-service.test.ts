import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  saveBudget: vi.fn(),
  deleteBudget: vi.fn(),
  updateBudget: vi.fn(),
  findCategory: vi.fn(),
}));

// Repositories are looked up by entity name, like the real code does.
vi.mock('@/shared/db/data-source', () => ({
  getDb: async () => ({
    query: mocks.query,
    getRepository: (name: string) =>
      name === 'categories'
        ? { findOneBy: mocks.findCategory }
        : {
            save: mocks.saveBudget,
            delete: mocks.deleteBudget,
            update: mocks.updateBudget,
          },
  }),
}));

import {
  createBudget,
  deleteBudget,
  getForecast,
  listBudgetProgress,
  updateBudget,
} from './budgets-service';

const CATEGORY_ID = '3b3c8c36-f67d-4b0e-aa47-eaefd7b8ed19';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.saveBudget.mockImplementation(async (v) => ({ id: 'b1', ...v }));
});

describe('listBudgetProgress', () => {
  it('queries the requested month for the user', async () => {
    mocks.query.mockResolvedValue([]);

    await listBudgetProgress('u1', { year: 2026, month: 11 });

    expect(mocks.query).toHaveBeenCalledWith(expect.any(String), [
      'u1',
      2026,
      11,
    ]);
    const sql = mocks.query.mock.calls[0][0] as string;
    expect(sql).toContain(`t.type = 'expense'`);
    // A budget without a category counts every expense.
    expect(sql).toContain('b."categoryId" is null or');
  });

  it('counts attached expenses only toward their own budget', async () => {
    mocks.query.mockResolvedValue([]);

    await listBudgetProgress('u1', { year: 2026, month: 11 });

    const sql = (mocks.query.mock.calls[0][0] as string).replace(/\s+/g, ' ');
    // Attached to this budget: counts here.
    expect(sql).toContain('t."budgetId" = b.id');
    // Unattached: falls back to matching by category.
    expect(sql).toContain('t."budgetId" is null and (b."categoryId" is null');
  });

  it('passes the category id through for the edit form', async () => {
    mocks.query.mockResolvedValue([
      {
        id: 'b1',
        goal: 'Food',
        categoryId: CATEGORY_ID,
        category: 'Food',
        amount: 10,
        spent: 1,
      },
    ]);

    const [budget] = await listBudgetProgress('u1', { year: 2026, month: 11 });

    expect(budget.categoryId).toBe(CATEGORY_ID);
  });

  it('lists the most important priority first', async () => {
    mocks.query.mockResolvedValue([]);

    await listBudgetProgress('u1', { year: 2026, month: 11 });

    const sql = mocks.query.mock.calls[0][0] as string;
    expect(sql).toMatch(
      /order by case b\.priority when 'required' then 0 when 'maybe' then 1/,
    );
  });

  it('adds the remaining amount', async () => {
    mocks.query.mockResolvedValue([
      { id: 'b1', goal: 'Food', category: 'Food', amount: 500, spent: 120.5 },
    ]);

    const [budget] = await listBudgetProgress('u1', { year: 2026, month: 11 });

    expect(budget).toMatchObject({ spent: 120.5, remaining: 379.5 });
  });

  it('reports a negative remaining amount when over budget', async () => {
    mocks.query.mockResolvedValue([
      { id: 'b1', goal: 'All', category: null, amount: 100, spent: 130.25 },
    ]);

    const [budget] = await listBudgetProgress('u1', { year: 2026, month: 11 });

    expect(budget.remaining).toBe(-30.25);
    expect(budget.category).toBeNull();
  });

  it('avoids floating point noise in the remaining amount', async () => {
    mocks.query.mockResolvedValue([
      { id: 'b1', goal: 'x', category: null, amount: 0.3, spent: 0.1 },
    ]);

    const [budget] = await listBudgetProgress('u1', { year: 2026, month: 1 });

    expect(budget.remaining).toBe(0.2);
  });
});

describe('getForecast', () => {
  it('forecasts from the month’s budgets and recorded income', async () => {
    mocks.query
      .mockResolvedValueOnce([
        {
          id: 'b1',
          goal: 'Rent',
          priority: 'required',
          category: null,
          amount: 800,
          spent: 800,
        },
        {
          id: 'b2',
          goal: 'Fun',
          priority: 'optional',
          category: null,
          amount: 300,
          spent: 50,
        },
      ])
      .mockResolvedValueOnce([{ income: 1000 }]);

    const forecast = await getForecast('u1', { year: 2026, month: 11 });

    expect(mocks.query).toHaveBeenLastCalledWith(
      expect.stringContaining("type = 'income'"),
      ['u1', 2026, 11],
    );
    expect(forecast.income).toBe(1000);
    expect(forecast.tiers.map((t) => t.cumulativePlanned)).toEqual([
      800, 800, 1100,
    ]);
    expect(forecast.tiers.map((t) => t.balance)).toEqual([200, 200, -100]);
  });

  it('treats a month without income as zero income', async () => {
    mocks.query.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const forecast = await getForecast('u1', { year: 2026, month: 11 });

    expect(forecast.income).toBe(0);
  });
});

describe('createBudget', () => {
  const input = { goal: 'Groceries', priority: 'maybe' as const, amount: 500 };

  it('saves a budget for one of the user’s categories', async () => {
    mocks.findCategory.mockResolvedValue({ id: CATEGORY_ID, userId: 'u1' });

    const budget = await createBudget('u1', {
      ...input,
      categoryId: CATEGORY_ID,
    });

    expect(mocks.findCategory).toHaveBeenCalledWith({
      id: CATEGORY_ID,
      userId: 'u1',
    });
    expect(mocks.saveBudget).toHaveBeenCalledWith({
      userId: 'u1',
      goal: 'Groceries',
      priority: 'maybe',
      categoryId: CATEGORY_ID,
      amount: '500.00',
    });
    expect(budget).toEqual({
      id: 'b1',
      goal: 'Groceries',
      priority: 'maybe',
      categoryId: CATEGORY_ID,
      amount: 500,
    });
  });

  it('refuses a category that is not the user’s and saves nothing', async () => {
    mocks.findCategory.mockResolvedValue(null);

    expect(
      await createBudget('u1', { ...input, categoryId: CATEGORY_ID }),
    ).toBeNull();
    expect(mocks.saveBudget).not.toHaveBeenCalled();
  });

  it('saves an overall budget without looking up a category', async () => {
    const budget = await createBudget('u1', input);

    expect(mocks.findCategory).not.toHaveBeenCalled();
    expect(mocks.saveBudget).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: null }),
    );
    expect(budget?.categoryId).toBeNull();
  });
});

describe('updateBudget', () => {
  const input = { goal: 'Groceries', priority: 'maybe' as const, amount: 500 };

  it('replaces the fields of the caller’s own budget', async () => {
    mocks.findCategory.mockResolvedValue({ id: CATEGORY_ID, userId: 'u1' });
    mocks.updateBudget.mockResolvedValue({ affected: 1 });

    const result = await updateBudget('u1', 'b1', {
      ...input,
      categoryId: CATEGORY_ID,
    });

    expect(mocks.updateBudget).toHaveBeenCalledWith(
      { id: 'b1', userId: 'u1' },
      {
        goal: 'Groceries',
        priority: 'maybe',
        categoryId: CATEGORY_ID,
        amount: '500.00',
      },
    );
    expect(result).toEqual({
      ok: true,
      budget: {
        id: 'b1',
        goal: 'Groceries',
        priority: 'maybe',
        categoryId: CATEGORY_ID,
        amount: 500,
      },
    });
  });

  it('can remove the category, making it an overall budget', async () => {
    mocks.updateBudget.mockResolvedValue({ affected: 1 });

    const result = await updateBudget('u1', 'b1', input);

    expect(mocks.findCategory).not.toHaveBeenCalled();
    expect(mocks.updateBudget).toHaveBeenCalledWith(
      { id: 'b1', userId: 'u1' },
      expect.objectContaining({ categoryId: null }),
    );
    expect(result.ok && result.budget.categoryId).toBeNull();
  });

  it('reports a missing budget, e.g. another user’s', async () => {
    mocks.updateBudget.mockResolvedValue({ affected: 0 });

    expect(await updateBudget('u1', 'someone-elses', input)).toEqual({
      ok: false,
      reason: 'budget',
    });
  });

  it('refuses a category that is not the user’s and changes nothing', async () => {
    mocks.findCategory.mockResolvedValue(null);

    expect(
      await updateBudget('u1', 'b1', { ...input, categoryId: CATEGORY_ID }),
    ).toEqual({ ok: false, reason: 'category' });
    expect(mocks.updateBudget).not.toHaveBeenCalled();
  });
});

describe('deleteBudget', () => {
  it('only deletes the caller’s own budget', async () => {
    mocks.deleteBudget.mockResolvedValue({ affected: 1 });

    expect(await deleteBudget('u1', 'b1')).toBe(true);
    expect(mocks.deleteBudget).toHaveBeenCalledWith({ id: 'b1', userId: 'u1' });
  });

  it('reports false when nothing matched', async () => {
    mocks.deleteBudget.mockResolvedValue({ affected: 0 });

    expect(await deleteBudget('u1', 'someone-elses')).toBe(false);
  });
});
