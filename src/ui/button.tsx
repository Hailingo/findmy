import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

type Variant = 'primary' | 'ghost';

const variants: Record<Variant, string> = {
  primary: 'bg-black text-white hover:bg-neutral-800',
  ghost: 'border border-neutral-300 hover:bg-neutral-100',
};

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        'rounded px-3 py-2 text-sm font-medium disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
