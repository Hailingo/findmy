'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { cn } from '@/shared/utils/cn';
import { api } from '@/shared/utils/fetcher';
import { formatMoney } from '@/shared/utils/format';
import type { BudgetProgressDto } from '@/shared/types/budget';
import { BUDGETS_KEY } from '../hooks/use-budgets';
import { BudgetForm } from './budget-form';
import { PriorityBadge } from './priority-badge';

export function BudgetItem({ budget: b }: { budget: BudgetProgressDto }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const remove = useMutation({
    mutationFn: () => api(`/api/budgets/${b.id}`, { method: 'DELETE' }),
    // Transactions attached to it lose their budget label.
    onSuccess: () =>
      Promise.all(
        [BUDGETS_KEY, ['transactions']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  const percent = (b.spent / b.amount) * 100;
  const over = b.remaining < 0;
  const tone = over
    ? 'bg-red-500'
    : percent >= 80
      ? 'bg-amber-500'
      : 'bg-green-500';

  if (editing) {
    return (
      <li className="border-t border-neutral-100 py-3">
        <BudgetForm budget={b} onClose={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-1 border-t border-neutral-100 py-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-medium">{b.goal}</div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-500">
            <PriorityBadge priority={b.priority} />
            {b.category ?? 'All categories'}
          </div>
        </div>
        <div className="flex shrink-0 gap-1 text-xs">
          <button
            type="button"
            aria-label={`Edit budget ${b.goal}`}
            className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
          <button
            type="button"
            aria-label={`Delete budget ${b.goal}`}
            disabled={remove.isPending}
            className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100 hover:text-red-700"
            onClick={() => remove.mutate()}
          >
            Delete
          </button>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${b.goal} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(Math.round(percent), 100)}
        className="h-2 overflow-hidden rounded-full bg-neutral-100"
      >
        <div
          className={cn('h-full', tone)}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-neutral-600">
        <span>
          {formatMoney(b.spent)} of {formatMoney(b.amount)} (
          {Math.round(percent)}%)
        </span>
        <span className={cn(over && 'font-medium text-red-700')}>
          {over
            ? `Over by ${formatMoney(-b.remaining)}`
            : `${formatMoney(b.remaining)} left`}
        </span>
      </div>
    </li>
  );
}
