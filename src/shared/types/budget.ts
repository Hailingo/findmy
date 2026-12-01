/** Most to least important; also the order budgets are listed in. */
export const BUDGET_PRIORITIES = ['required', 'maybe', 'optional'] as const;

export type BudgetPriority = (typeof BUDGET_PRIORITIES)[number];

export type BudgetDto = {
  id: string;
  goal: string;
  priority: BudgetPriority;
  /** Null for a budget that covers all expenses. */
  categoryId: string | null;
  amount: number;
};

/** One priority level of the forecast, plus the running total up to it. */
export type ForecastTierDto = {
  priority: BudgetPriority;
  /** Number of budgets with this priority. */
  count: number;
  limit: number;
  spent: number;
  /** Expected spending: each budget's limit, or its spending if that is more. */
  planned: number;
  /** Planned spending of this priority and every more important one. */
  cumulativePlanned: number;
  /** Income minus `cumulativePlanned`; negative means it is not affordable. */
  balance: number;
};

export type ForecastDto = {
  /** Income recorded in the month. */
  income: number;
  /** One entry per priority, most important first. */
  tiers: ForecastTierDto[];
};

/** A budget with how much of it was spent in the requested month. */
export type BudgetProgressDto = {
  id: string;
  goal: string;
  priority: BudgetPriority;
  /** Null for a budget that covers all expenses. */
  categoryId: string | null;
  /** Category name, or null for a budget that covers all expenses. */
  category: string | null;
  amount: number;
  spent: number;
  /** Negative when over budget. */
  remaining: number;
};
