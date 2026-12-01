'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useCategories } from '@/features/categories';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import { BUDGET_PRIORITIES, type BudgetPriority } from '@/shared/types/budget';
import { postJson } from '@/shared/utils/fetcher';
import { fieldError } from '@/shared/utils/form';
import { BUDGETS_KEY } from '../hooks/use-budgets';
import { PRIORITY_LABELS } from '../priority';
import { createBudgetSchema } from '../schemas';

// The form keeps the amount as text and "any category" as ''; the API schema
// expects a number and an omitted category.
const formSchema = createBudgetSchema.extend({
  amount: z.string().refine((v) => Number(v) > 0, 'Must be greater than 0'),
  categoryId: z.string(),
});

export function BudgetForm() {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();

  const create = useMutation({
    mutationFn: (v: z.infer<typeof formSchema>) =>
      postJson('/api/budgets', {
        goal: v.goal,
        priority: v.priority,
        amount: Number(v.amount),
        categoryId: v.categoryId || undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: BUDGETS_KEY }),
  });

  const form = useForm({
    defaultValues: {
      goal: '',
      priority: 'required' as BudgetPriority,
      categoryId: '',
      amount: '',
    },
    validators: { onChange: formSchema, onBlur: formSchema },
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
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <form.Field name="goal">
        {(f) => (
          <Field label="Goal" error={fieldError(f.state.meta)}>
            <Input
              placeholder="e.g. Keep groceries under control"
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </Field>
        )}
      </form.Field>

      <div className="grid grid-cols-2 gap-3">
        <form.Field name="categoryId">
          {(f) => (
            <Field label="Category (optional)">
              <Select
                value={f.state.value}
                onBlur={f.handleBlur}
                onChange={(e) => f.handleChange(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Field name="priority">
          {(f) => (
            <Field label="Priority">
              <Select
                value={f.state.value}
                onBlur={f.handleBlur}
                onChange={(e) =>
                  f.handleChange(e.target.value as BudgetPriority)
                }
              >
                {BUDGET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </form.Field>
      </div>

      <form.Field name="amount">
        {(f) => (
          <Field label="Monthly limit (UAH)" error={fieldError(f.state.meta)}>
            <Input
              inputMode="decimal"
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </Field>
        )}
      </form.Field>

      {create.error && (
        <p className="text-xs text-red-600">{create.error.message}</p>
      )}
      <Button disabled={create.isPending}>Add budget</Button>
    </form>
  );
}
