'use client';

import { cn } from '@/shared/utils/cn';
import { formatMoney } from '@/shared/utils/format';
import type { BudgetPriority } from '@/shared/types/budget';
import { useForecast } from '../hooks/use-forecast';

// Each row is a running total, so say what it includes.
const SCENARIO_LABELS: Record<BudgetPriority, string> = {
  required: 'Required only',
  maybe: 'Required + maybe',
  optional: 'Everything',
};

export function ForecastCard({ year, month }: { year: number; month: number }) {
  const { data } = useForecast(year, month);

  // Nothing to forecast until at least one budget exists.
  if (!data || data.tiers.every((t) => t.count === 0)) return null;

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <h3 className="font-medium">Expense forecast</h3>
        <span className="text-xs text-neutral-500">
          Income: {formatMoney(data.income)}
        </span>
      </div>

      <table className="w-full">
        <thead className="text-left text-xs text-neutral-500">
          <tr>
            <th className="pr-2 font-medium">If you keep</th>
            <th className="pl-2 text-right font-medium">Spending</th>
            <th className="pl-2 text-right font-medium">Left</th>
          </tr>
        </thead>
        <tbody>
          {data.tiers
            .filter((t) => t.count > 0)
            .map((t) => (
              <tr key={t.priority} className="border-t border-neutral-100">
                <td className="py-1.5 pr-2 text-xs text-neutral-600">
                  {SCENARIO_LABELS[t.priority]}
                </td>
                <td className="pl-2 text-right whitespace-nowrap">
                  {formatMoney(t.cumulativePlanned)}
                </td>
                <td
                  className={cn(
                    'pl-2 text-right whitespace-nowrap',
                    t.balance < 0
                      ? 'font-medium text-red-700'
                      : 'text-green-700',
                  )}
                >
                  {formatMoney(t.balance)}
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      <p className="text-xs text-neutral-500">
        Assumes each budget is used in full, or what you already spent if that
        is more. Budgets are added up as separate items, and spending outside
        them is not included.
      </p>
    </section>
  );
}
