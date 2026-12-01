export type TransactionType = 'income' | 'expense';

export type CategoryDto = {
  id: string;
  name: string;
};

export type TransactionDto = {
  id: string;
  type: TransactionType;
  name: string;
  amount: number;
  date: string;
  /** Null for uncategorized transactions. */
  category: string | null;
  /** The budget it is attached to, if any. */
  budgetId: string | null;
  /** That budget's goal, if any. */
  budget: string | null;
};

export type TransactionsPage = {
  items: TransactionDto[];
  nextCursor: string | null;
};

export type StatsDto = {
  totals: { income: number; expense: number };
  /** `category` is null for uncategorized transactions. */
  byCategory: { category: string | null; income: number; expense: number }[];
  byMonth: { month: number; income: number; expense: number }[];
};
