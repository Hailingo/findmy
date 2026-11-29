'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { cn } from '@/shared/utils/cn';

const schema = z.object({ token: z.string().length(6, 'Enter 6 digits') });

export function TwoFactorForm() {
  const setup = useQuery({
    queryKey: ['2fa-setup'],
    queryFn: async () =>
      (await fetch('/api/2fa')).json() as Promise<{
        secret: string;
        qr: string;
      }>,
    staleTime: Infinity,
  });

  const verify = useMutation({
    mutationFn: async (token: string) =>
      (
        await fetch('/api/2fa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ secret: setup.data?.secret, token }),
        })
      ).json() as Promise<{ verified: boolean }>,
  });

  const form = useForm({
    defaultValues: { token: '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) => verify.mutateAsync(value.token),
  });

  return (
    <div className="flex flex-col items-center gap-4">
      {setup.data && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={setup.data.qr} alt="2FA QR code" className="size-48" />
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        <form.Field name="token">
          {(field) => (
            <>
              <input
                className="rounded border px-3 py-2"
                placeholder="123456"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors[0] && (
                <p className="text-sm text-red-600">
                  {field.state.meta.errors[0].message}
                </p>
              )}
            </>
          )}
        </form.Field>
        <button
          className={cn(
            'rounded bg-black px-3 py-2 text-white',
            verify.isPending && 'opacity-50',
          )}
          disabled={verify.isPending}
        >
          Verify
        </button>
        {verify.data && (
          <p>{verify.data.verified ? 'Verified ✅' : 'Invalid code ❌'}</p>
        )}
      </form>
    </div>
  );
}
