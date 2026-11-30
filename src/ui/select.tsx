'use client';

import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';
import { controlClassName, useFieldInvalid } from './field-context';

export function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const invalid = useFieldInvalid();
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(controlClassName, className)}
      {...props}
    />
  );
}
