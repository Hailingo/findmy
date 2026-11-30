import { cn } from '@/shared/utils/cn';
import { formatMoney } from '@/shared/utils/format';

const tones = {
  income: 'bg-green-50 text-green-700',
  expense: 'bg-red-50 text-red-700',
};

export function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: keyof typeof tones;
}) {
  return (
    <div className={cn('rounded p-3', tones[tone])}>
      <div className="text-neutral-600">{label}</div>
      <div className="text-lg font-semibold">{formatMoney(value)}</div>
    </div>
  );
}
