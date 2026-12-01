import {
  BUDGET_PRIORITIES,
  type BudgetProgressDto,
  type ForecastDto,
} from '@/shared/types/budget';

const round2 = (n: number) => Math.round(n * 100) / 100;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/**
 * Forecasts the month's expenses by priority. Budgets are treated as separate
 * line items and assumed to be used in full; a budget that is already over its
 * limit counts for what was actually spent. Running totals go from the most to
 * the least important priority, so each step shows what the plan would cost
 * and whether the month's income covers it.
 */
export function buildForecast(
  budgets: BudgetProgressDto[],
  income: number,
): ForecastDto {
  let cumulative = 0;

  const tiers = BUDGET_PRIORITIES.map((priority) => {
    const items = budgets.filter((b) => b.priority === priority);
    const planned = sum(items.map((b) => Math.max(b.amount, b.spent)));
    cumulative += planned;

    return {
      priority,
      count: items.length,
      limit: round2(sum(items.map((b) => b.amount))),
      spent: round2(sum(items.map((b) => b.spent))),
      planned: round2(planned),
      cumulativePlanned: round2(cumulative),
      balance: round2(income - cumulative),
    };
  });

  return { income: round2(income), tiers };
}
