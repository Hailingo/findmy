'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useCategories } from '@/features/categories';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import {
  BUDGET_PRIORITIES,
  type BudgetPriority,
  type BudgetProgressDto,
} from '@/shared/types/budget';
import { api, postJson } from '@/shared/utils/fetcher';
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

type FormValues = z.infer<typeof formSchema>;

/**
 * Adds a budget, or edits `budget` when one is given. `onClose` runs after a
 * successful save and when editing is cancelled.
 */
export function BudgetForm({
  budget,
  onClose,
}: {
  budget?: BudgetProgressDto;
  onClose?: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const editing = !!budget;

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const body = {
        goal: v.goal,
        priority: v.priority,
        amount: Number(v.amount),
        categoryId: v.categoryId || undefined,
      };
      return budget
        ? api(`/api/budgets/${budget.id}`, {
            method: 'PUT',
            body: JSON.stringify(body),
          })
        : postJson('/api/budgets', body);
    },
    // A renamed budget shows its new name on attached transactions.
    onSuccess: () =>
      Promise.all(
        [BUDGETS_KEY, ['transactions']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  const form = useForm({
    defaultValues: {
      goal: budget?.goal ?? '',
      priority: (budget?.priority ?? 'required') as BudgetPriority,
      categoryId: budget?.categoryId ?? '',
      amount: budget ? String(budget.amount) : '',
    },
    validators: { onChange: formSchema, onBlur: formSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await save.mutateAsync(value);
        if (!editing) formApi.reset();
        onClose?.();
      } catch {
        // shown through save.error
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

      {save.error && (
        <p className="text-xs text-red-600">{save.error.message}</p>
      )}
      <div className="flex gap-2">
        <Button className="flex-1" disabled={save.isPending}>
          {editing ? 'Save changes' : 'Add budget'}
        </Button>
        {editing && (
          <Button
            type="button"
            variant="ghost"
            disabled={save.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
