import { cn } from '@/shared/utils/cn';
import type { BudgetPriority } from '@/shared/types/budget';
import { PRIORITY_LABELS } from '../priority';

const styles: Record<BudgetPriority, string> = {
  required: 'bg-neutral-900 text-white',
  maybe: 'bg-amber-100 text-amber-800',
  optional: 'bg-neutral-100 text-neutral-600',
};

export function PriorityBadge({ priority }: { priority: BudgetPriority }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px] font-medium',
        styles[priority],
      )}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
