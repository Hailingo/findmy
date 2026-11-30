'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { postJson } from '@/shared/utils/fetcher';
import { fieldError } from '@/shared/utils/form';
import type { CategoryDto } from '@/shared/types/transaction';
import { CATEGORIES_KEY } from '../hooks/use-categories';
import { createCategorySchema } from '../schemas';

export function CategoryForm() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: (v: { name: string }) =>
      postJson<CategoryDto>('/api/categories', v),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });

  const form = useForm({
    defaultValues: { name: '' },
    validators: {
      onChange: createCategorySchema,
      onBlur: createCategorySchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await create.mutateAsync(value);
        formApi.reset();
      } catch {
        // shown through create.error
      }
    },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <div className="flex items-start gap-2">
        <form.Field name="name">
          {(f) => (
            <div className="flex-1">
              <Field label="New category" error={fieldError(f.state.meta)}>
                <Input
                  placeholder="e.g. Groceries"
                  value={f.state.value}
                  onBlur={f.handleBlur}
                  onChange={(e) => {
                    create.reset();
                    f.handleChange(e.target.value);
                  }}
                />
              </Field>
            </div>
          )}
        </form.Field>
        <Button className="mt-[1.625rem]" disabled={create.isPending}>
          Add
        </Button>
      </div>
      {create.error && (
        <p className="text-xs text-red-600">{create.error.message}</p>
      )}
    </form>
  );
}
