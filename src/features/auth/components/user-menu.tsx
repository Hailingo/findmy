'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/ui/button';
import { postJson } from '@/shared/utils/fetcher';
import { ME_KEY, useMe } from '../hooks/use-me';

export function UserMenu() {
  const queryClient = useQueryClient();
  const { data } = useMe();
  const signOut = useMutation({
    mutationFn: () => postJson('/api/auth/sign-out', {}),
    onSuccess: () => {
      // Drop cached user data so the next user never sees the previous one's,
      // and tell the auth gate right away that nobody is signed in.
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== ME_KEY[0],
      });
      queryClient.setQueryData(ME_KEY, null);
    },
  });

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-neutral-600">{data?.email}</span>
      <Button
        variant="ghost"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        Log out
      </Button>
    </div>
  );
}
