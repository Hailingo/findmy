'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/utils/fetcher';
import { CATEGORIES_KEY, useCategories } from '../hooks/use-categories';
import { CategoryForm } from './category-form';

export function CategoryList() {
  const queryClient = useQueryClient();
  const { data = [] } = useCategories();

  const remove = useMutation({
    mutationFn: (id: string) =>
      api(`/api/categories/${id}`, { method: 'DELETE' }),
    // Its transactions stay and become uncategorized, and its budgets are
    // deleted, so refresh those too.
    onSuccess: () =>
      Promise.all(
        [CATEGORIES_KEY, ['transactions'], ['stats'], ['budgets']].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Categories</h2>
      <CategoryForm />
      {data.length === 0 ? (
        <p className="text-sm text-neutral-500">
          No categories yet. Add one above or while adding a transaction.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {data.map(({ id, name }) => (
            <li
              key={id}
              className="flex items-center gap-1 rounded-full bg-neutral-100 py-1 pr-1 pl-3 text-sm"
            >
              {name}
              <button
                type="button"
                aria-label={`Delete category ${name}`}
                disabled={remove.isPending}
                className="rounded-full px-2 text-neutral-500 hover:bg-neutral-200"
                onClick={() => remove.mutate(id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
