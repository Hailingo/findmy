'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/shared/utils/cn';
import { formatMoney } from '@/shared/utils/format';
import { useTransactions } from '../hooks/use-transactions';

export function TransactionList() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useTransactions();
  const sentinel = useRef<HTMLDivElement>(null);

  // Lazy loading: fetch the next page of 50 when the sentinel scrolls into view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  if (isPending) return <p className="text-sm text-neutral-500">Loading…</p>;
  if (items.length === 0) {
    return <p className="text-sm text-neutral-500">No transactions yet.</p>;
  }

  return (
    <div className="flex flex-col">
      <table className="w-full text-sm">
        <thead className="text-left text-neutral-500">
          <tr>
            <th className="py-2 font-medium">Date</th>
            <th className="font-medium">Category</th>
            <th className="font-medium">Name</th>
            <th className="text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} className="border-t border-neutral-100">
              <td className="py-2 whitespace-nowrap">{t.date}</td>
              <td className={cn(!t.category && 'text-neutral-400')}>
                {t.category ?? 'Uncategorized'}
              </td>
              <td>{t.name}</td>
              <td
                className={cn(
                  'text-right whitespace-nowrap',
                  t.type === 'income' ? 'text-green-700' : 'text-red-700',
                )}
              >
                {t.type === 'income' ? '+' : '−'}
                {formatMoney(t.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div
        ref={sentinel}
        className="h-8 py-2 text-center text-xs text-neutral-400"
      >
        {isFetchingNextPage ? 'Loading…' : null}
      </div>
    </div>
  );
}
