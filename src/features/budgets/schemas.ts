import { z } from 'zod';
import { BUDGET_PRIORITIES } from '@/shared/types/budget';

export const createBudgetSchema = z.object({
  goal: z.string().trim().min(1, 'Required').max(255),
  priority: z.enum(BUDGET_PRIORITIES),
  amount: z.number().positive('Must be greater than 0').max(9_999_999_999.99),
  /** Optional: without a category the budget limits all expenses. */
  categoryId: z.uuid().optional(),
});

/** An update replaces every field, so it has the same shape as a new budget. */
export const updateBudgetSchema = createBudgetSchema;

export const budgetPeriodSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type BudgetPeriod = z.infer<typeof budgetPeriodSchema>;
