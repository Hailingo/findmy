import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());

vi.mock('@/shared/db/data-source', () => ({
  getDb: async () => ({ query }),
}));

import { getStats } from './stats-service';

const emptyRow = { income: 0, expense: 0 };

beforeEach(() => {
  query.mockReset();
  query
    .mockResolvedValueOnce([{ income: 10, expense: 4 }]) // totals
    .mockResolvedValueOnce([{ category: null, ...emptyRow }]) // byCategory
    .mockResolvedValueOnce([{ month: 10, ...emptyRow }]); // byMonth
});

const [totals, byCategory, byMonth] = [0, 1, 2];
const call = (n: number) => ({
  sql: query.mock.calls[n][0] as string,
  args: query.mock.calls[n][1] as unknown[],
});

describe('getStats', () => {
  it('returns totals and both breakdowns', async () => {
    const stats = await getStats('u1', { year: 2025 });

    expect(stats.totals).toEqual({ income: 10, expense: 4 });
    expect(stats.byCategory).toEqual([{ category: null, ...emptyRow }]);
    expect(stats.byMonth).toEqual([{ month: 10, ...emptyRow }]);
  });

  it('filters by year only', async () => {
    await getStats('u1', { year: 2025 });

    for (const n of [totals, byCategory, byMonth]) {
      expect(call(n).args).toEqual(['u1', 2025]);
      expect(call(n).sql).not.toMatch(/and extract\(month/);
    }
  });

  it('applies the month to totals and the category breakdown only', async () => {
    await getStats('u1', { year: 2025, month: 10 });

    expect(call(totals).args).toEqual(['u1', 2025, 10]);
    expect(call(byCategory).args).toEqual(['u1', 2025, 10]);
    expect(call(byMonth).args).toEqual(['u1', 2025]);
  });

  it('applies the category to totals and the month breakdown only', async () => {
    await getStats('u1', { year: 2025, category: 'Food' });

    expect(call(totals).args).toEqual(['u1', 2025, 'Food']);
    expect(call(totals).sql).toContain('lower($3)');
    expect(call(byCategory).args).toEqual(['u1', 2025]);
    expect(call(byMonth).args).toEqual(['u1', 2025, 'Food']);
    expect(call(byMonth).sql).toContain('lower($3)');
  });

  it('numbers month and category placeholders correctly together', async () => {
    await getStats('u1', { year: 2025, month: 10, category: 'Food' });

    expect(call(totals).args).toEqual(['u1', 2025, 10, 'Food']);
    expect(call(totals).sql).toContain('extract(month from t.date) = $3');
    expect(call(totals).sql).toContain('lower($4)');
  });

  it('includes uncategorized transactions in the category breakdown', async () => {
    await getStats('u1', { year: 2025 });

    expect(call(byCategory).sql).toContain('left join categories');
  });
});
