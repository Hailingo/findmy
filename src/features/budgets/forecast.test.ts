import { describe, expect, it } from 'vitest';
import type { BudgetPriority, BudgetProgressDto } from '@/shared/types/budget';
import { buildForecast } from './forecast';

const budget = (
  priority: BudgetPriority,
  amount: number,
  spent: number,
): BudgetProgressDto => ({
  id: `${priority}-${amount}`,
  goal: priority,
  priority,
  categoryId: null,
  category: null,
  amount,
  spent,
  remaining: amount - spent,
});

describe('buildForecast', () => {
  it('returns one tier per priority, most important first', () => {
    const { tiers } = buildForecast([], 1000);

    expect(tiers.map((t) => t.priority)).toEqual([
      'required',
      'maybe',
      'optional',
    ]);
    expect(tiers.every((t) => t.count === 0 && t.planned === 0)).toBe(true);
  });

  it('adds up the tiers into running totals and balances', () => {
    const { tiers } = buildForecast(
      [
        budget('required', 500, 100),
        budget('required', 200, 0),
        budget('maybe', 300, 0),
        budget('optional', 400, 0),
      ],
      1500,
    );

    expect(tiers.map((t) => t.planned)).toEqual([700, 300, 400]);
    expect(tiers.map((t) => t.cumulativePlanned)).toEqual([700, 1000, 1400]);
    expect(tiers.map((t) => t.balance)).toEqual([800, 500, 100]);
    expect(tiers.map((t) => t.count)).toEqual([2, 1, 1]);
  });

  it('plans for what was spent when a budget is already over its limit', () => {
    const { tiers } = buildForecast([budget('required', 100, 160)], 1000);

    expect(tiers[0]).toMatchObject({ limit: 100, spent: 160, planned: 160 });
  });

  it('shows a negative balance when income does not cover the plan', () => {
    const { tiers } = buildForecast(
      [budget('required', 800, 0), budget('optional', 500, 0)],
      1000,
    );

    expect(tiers[0].balance).toBe(200);
    expect(tiers[2].balance).toBe(-300);
  });

  it('avoids floating point noise', () => {
    const { tiers } = buildForecast(
      [budget('required', 0.1, 0), budget('maybe', 0.2, 0)],
      1,
    );

    expect(tiers[1].cumulativePlanned).toBe(0.3);
    expect(tiers[1].balance).toBe(0.7);
  });

  it('keeps a tier’s running total when it has no budgets', () => {
    const { tiers } = buildForecast([budget('required', 100, 0)], 500);

    expect(tiers.map((t) => t.cumulativePlanned)).toEqual([100, 100, 100]);
  });
});
