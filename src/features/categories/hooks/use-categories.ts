import { useQuery } from '@tanstack/react-query';
import type { CategoryDto } from '@/shared/types/transaction';
import { api } from '@/shared/utils/fetcher';

export const CATEGORIES_KEY = ['categories'];

export function useCategories() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => api<CategoryDto[]>('/api/categories'),
  });
}
