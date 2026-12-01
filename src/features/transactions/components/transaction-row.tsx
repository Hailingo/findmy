'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/shared/utils/cn';
import { api } from '@/shared/utils/fetcher';
import { formatMoney } from '@/shared/utils/format';
import type { TransactionDto } from '@/shared/types/transaction';
import { TRANSACTIONS_KEY } from '../hooks/use-transactions';

export function TransactionRow({
  transaction: t,
}: {
  transaction: TransactionDto;
}) {
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: () => api(`/api/transactions/${t.id}`, { method: 'DELETE' }),
    onSuccess: () =>
      Promise.all(
        [TRANSACTIONS_KEY, ['stats'], ['budgets']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  return (
    <tr className="border-t border-neutral-100">
      <td className="py-2 whitespace-nowrap">{t.date}</td>
      <td className={cn(!t.category && 'text-neutral-400')}>
        {t.category ?? 'Uncategorized'}
      </td>
      <td>
        {t.name}
        {t.budget && (
          <div className="text-xs text-neutral-500">Budget: {t.budget}</div>
        )}
      </td>
      <td
        className={cn(
          'text-right whitespace-nowrap',
          t.type === 'income' ? 'text-green-700' : 'text-red-700',
        )}
      >
        {t.type === 'income' ? '+' : '−'}
        {formatMoney(t.amount)}
      </td>
      <td className="pl-2 text-right">
        <button
          type="button"
          aria-label={`Delete transaction ${t.name}`}
          disabled={remove.isPending}
          className="rounded px-2 text-neutral-400 hover:bg-neutral-100 hover:text-red-700"
          onClick={() => remove.mutate()}
        >
          ×
        </button>
      </td>
    </tr>
  );
}
