import { z } from 'zod';

export const PAGE_SIZE = 50;

export const createTransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  name: z.string().trim().min(1, 'Required').max(255),
  amount: z.number().positive('Must be greater than 0').max(9_999_999_999.99),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  /** Optional: a transaction may have no category. */
  category: z.string().trim().max(64).optional(),
  /** Optional: the budget item this expense counts toward. */
  budgetId: z.uuid().optional(),
});

/** An update replaces every field, so it has the same shape as a new one. */
export const updateTransactionSchema = createTransactionSchema;

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
