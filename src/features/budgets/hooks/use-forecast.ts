import { useQuery } from '@tanstack/react-query';
import type { ForecastDto } from '@/shared/types/budget';
import { api } from '@/shared/utils/fetcher';
import { BUDGETS_KEY } from './use-budgets';

export function useForecast(year: number, month: number) {
  return useQuery({
    // Shares the budgets prefix, so anything that refreshes budgets
    // (transactions, categories) refreshes the forecast too.
    queryKey: [...BUDGETS_KEY, 'forecast', year, month],
    queryFn: () =>
      api<ForecastDto>(`/api/budgets/forecast?year=${year}&month=${month}`),
  });
}
