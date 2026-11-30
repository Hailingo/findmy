'use client';

import type { ReactNode } from 'react';
import { FieldInvalidProvider } from './field-context';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <FieldInvalidProvider value={!!error}>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-neutral-600">{label}</span>
        {children}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </label>
    </FieldInvalidProvider>
  );
}
