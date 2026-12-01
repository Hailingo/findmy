'use client';

import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';
import { controlClassName, useFieldInvalid } from './field-context';

// The native arrow sits flush against the right edge and cannot be padded, so
// hide it and draw our own with the same spacing as the text on the left.
const chevron = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='#737373' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M5 7.5l5 5 5-5'/></svg>",
)}")`;

export function Select({
  className,
  style,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const invalid = useFieldInvalid();
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(
        controlClassName,
        'appearance-none bg-white bg-[length:1rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-10',
        className,
      )}
      style={{ backgroundImage: chevron, ...style }}
      {...props}
    />
  );
}
