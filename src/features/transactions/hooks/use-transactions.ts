import { useInfiniteQuery } from '@tanstack/react-query';
import type { TransactionsPage } from '@/shared/types/transaction';
import { api } from '@/shared/utils/fetcher';

export const TRANSACTIONS_KEY = ['transactions'];

export function useTransactions() {
  return useInfiniteQuery({
    queryKey: TRANSACTIONS_KEY,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      api<TransactionsPage>(
        pageParam
          ? `/api/transactions?cursor=${encodeURIComponent(pageParam)}`
          : '/api/transactions',
      ),
    getNextPageParam: (last) => last.nextCursor,
  });
}
