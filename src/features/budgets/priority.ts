import type { BudgetPriority } from '@/shared/types/budget';

export const PRIORITY_LABELS: Record<BudgetPriority, string> = {
  required: 'Required',
  maybe: 'Maybe',
  optional: 'Optional',
};
