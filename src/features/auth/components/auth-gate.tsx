'use client';

import type { ReactNode } from 'react';
import { useMe } from '../hooks/use-me';
import { AuthPanel } from './auth-panel';

/** Renders the app for signed-in users and the auth panel otherwise. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { data, isPending } = useMe();

  if (isPending) return null;
  if (!data) {
    return (
      <main className="flex min-h-screen items-center p-6">
        <AuthPanel />
      </main>
    );
  }
  return <>{children}</>;
}
