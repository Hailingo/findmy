'use client';

import { useEffect, useRef } from 'react';
import { useTransactions } from '../hooks/use-transactions';
import { TransactionRow } from './transaction-row';

export function TransactionList() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useTransactions();
  const container = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // Lazy loading: fetch the next page of 50 when the sentinel scrolls into
  // view inside the list's own scroll container (not the browser window).
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { root: container.current, rootMargin: '200px' },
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
    // Fills the space left by its parent and scrolls on its own; on small
    // screens, where the page scrolls instead, it gets a capped height.
    <div
      ref={container}
      className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-neutral-200 px-4 max-lg:max-h-[60vh]"
    >
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-white text-left text-neutral-500">
          <tr>
            <th className="py-2 font-medium">Date</th>
            <th className="font-medium">Category</th>
            <th className="font-medium">Name</th>
            <th className="text-right font-medium">Amount</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <TransactionRow key={t.id} transaction={t} />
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
