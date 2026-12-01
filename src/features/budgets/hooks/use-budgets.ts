import { useQuery } from '@tanstack/react-query';
import type { BudgetProgressDto } from '@/shared/types/budget';
import { api } from '@/shared/utils/fetcher';

export const BUDGETS_KEY = ['budgets'];

export function useBudgets(year: number, month: number) {
  return useQuery({
    queryKey: [...BUDGETS_KEY, year, month],
    queryFn: () =>
      api<BudgetProgressDto[]>(`/api/budgets?year=${year}&month=${month}`),
  });
}
