import { useQuery } from '@tanstack/react-query';
import { ApiError, api } from '@/shared/utils/fetcher';

export const ME_KEY = ['me'];

export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await api<{ email: string }>('/api/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    // Keeps the default retries: a 401 is already turned into `null` above, so
    // only real failures retry, instead of looking like a sign-out.
  });
}
