'use client';

import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';
import { controlClassName, useFieldInvalid } from './field-context';

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const invalid = useFieldInvalid();
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(controlClassName, className)}
      {...props}
    />
  );
}
