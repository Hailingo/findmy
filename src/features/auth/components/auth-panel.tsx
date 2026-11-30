'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { postJson } from '@/shared/utils/fetcher';
import { fieldError } from '@/shared/utils/form';
import { signInSchema, signUpSchema } from '../schemas';
import { ME_KEY } from '../hooks/use-me';

type Mode = 'sign-in' | 'sign-up';
type Qr = { qr: string; secret: string };

export function AuthPanel() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('sign-in');
  const [qr, setQr] = useState<Qr | null>(null);

  const signUp = useMutation({
    mutationFn: (v: { email: string; password: string }) =>
      postJson<Qr>('/api/auth/sign-up', v),
    onSuccess: (data) => {
      setQr(data);
      setMode('sign-in');
    },
  });

  const signIn = useMutation({
    mutationFn: (v: { email: string; password: string; token: string }) =>
      postJson('/api/auth/sign-in', v),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });

  const signUpForm = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: signUpSchema, onBlur: signUpSchema },
    onSubmit: ({ value }) => signUp.mutateAsync(value).catch(() => {}),
  });

  const signInForm = useForm({
    defaultValues: { email: '', password: '', token: '' },
    validators: { onChange: signInSchema, onBlur: signInSchema },
    onSubmit: ({ value }) => signIn.mutateAsync(value).catch(() => {}),
  });

  const switchMode = (next: Mode) => {
    setMode(next);
    setQr(null);
    signIn.reset();
    signUp.reset();
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border border-neutral-200 p-6">
      <h1 className="text-xl font-semibold">
        {mode === 'sign-in' ? 'Sign in' : 'Create account'}
      </h1>

      {qr && (
        <div className="flex flex-col items-center gap-2 rounded bg-neutral-50 p-3 text-center text-sm">
          <p>
            Scan this QR code in your authenticator app, then sign in with the
            code it shows.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.qr} alt="2FA QR code" className="size-44" />
          <code className="text-xs break-all">{qr.secret}</code>
        </div>
      )}

      {mode === 'sign-up' ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            signUpForm.handleSubmit();
          }}
        >
          <signUpForm.Field name="email">
            {(f) => (
              <Field label="Email" error={fieldError(f.state.meta)}>
                <Input
                  type="email"
                  autoComplete="email"
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </Field>
            )}
          </signUpForm.Field>
          <signUpForm.Field name="password">
            {(f) => (
              <Field label="Password" error={fieldError(f.state.meta)}>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </Field>
            )}
          </signUpForm.Field>
          {signUp.error && (
            <p className="text-sm text-red-600">{signUp.error.message}</p>
          )}
          <Button disabled={signUp.isPending}>Sign up</Button>
        </form>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            signInForm.handleSubmit();
          }}
        >
          <signInForm.Field name="email">
            {(f) => (
              <Field label="Email" error={fieldError(f.state.meta)}>
                <Input
                  type="email"
                  autoComplete="email"
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </Field>
            )}
          </signInForm.Field>
          <signInForm.Field name="password">
            {(f) => (
              <Field label="Password" error={fieldError(f.state.meta)}>
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </Field>
            )}
          </signInForm.Field>
          <signInForm.Field name="token">
            {(f) => (
              <Field label="2FA code" error={fieldError(f.state.meta)}>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </Field>
            )}
          </signInForm.Field>
          {signIn.error && (
            <p className="text-sm text-red-600">{signIn.error.message}</p>
          )}
          <Button disabled={signIn.isPending}>Sign in</Button>
        </form>
      )}

      <button
        type="button"
        className="text-sm text-neutral-600 underline"
        onClick={() => switchMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
      >
        {mode === 'sign-in'
          ? 'No account? Sign up'
          : 'Already have an account? Sign in'}
      </button>
    </div>
  );
}
