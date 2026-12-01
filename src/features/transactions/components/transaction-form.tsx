'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { z } from 'zod';
import { PRIORITY_LABELS, useBudgets } from '@/features/budgets';
import { CATEGORIES_KEY, useCategories } from '@/features/categories';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import { postJson } from '@/shared/utils/fetcher';
import { fieldError } from '@/shared/utils/form';
import { prefillCategory } from '../prefill-category';
import { createTransactionSchema } from '../schemas';
import { TRANSACTIONS_KEY } from '../hooks/use-transactions';

// The form keeps the amount as text and an empty category or budget as '';
// the API schema expects a number and optional values.
const formSchema = createTransactionSchema.extend({
  amount: z.string().refine((v) => Number(v) > 0, 'Must be greater than 0'),
  category: z.string().trim().max(64),
  budgetId: z.string(),
});

const today = () => new Date().toISOString().slice(0, 10);

export function TransactionForm() {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  // The budget list is the same every month; the current one is enough here.
  const now = new Date();
  const { data: budgets = [] } = useBudgets(
    now.getFullYear(),
    now.getMonth() + 1,
  );

  const create = useMutation({
    mutationFn: (v: z.infer<typeof formSchema>) =>
      postJson('/api/transactions', {
        ...v,
        amount: Number(v.amount),
        category: v.category || undefined,
        // Only expenses count toward a budget.
        budgetId: v.type === 'expense' ? v.budgetId || undefined : undefined,
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
      ]),
  });

  const form = useForm({
    defaultValues: {
      type: 'expense' as 'income' | 'expense',
      date: today(),
      category: '',
      budgetId: '',
      name: '',
      amount: '',
    },
    validators: { onChange: formSchema, onBlur: formSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await create.mutateAsync(value);
        formApi.reset({ ...value, name: '', amount: '' });
      } catch {
        // shown through create.error
      }
    },
  });

  // Choosing a budget fills in its category, unless the user typed their own.
  const lastPrefilled = useRef<string | undefined>(undefined);
  const chooseBudget = (budgetId: string) => {
    const category = prefillCategory({
      current: form.getFieldValue('category'),
      lastPrefilled: lastPrefilled.current,
      budgetCategory: budgets.find((b) => b.id === budgetId)?.category ?? null,
    });
    if (category === undefined) return;
    form.setFieldValue('category', category);
    lastPrefilled.current = category;
  };

  return (
    <form
      noValidate
      className="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 p-4 sm:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <form.Field name="type">
        {(f) => (
          <Field label="Type">
            <Select
              value={f.state.value}
              onChange={(e) =>
                f.handleChange(e.target.value as 'income' | 'expense')
              }
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Field name="date">
        {(f) => (
          <Field label="Date" error={fieldError(f.state.meta)}>
            <Input
              type="date"
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </Field>
        )}
      </form.Field>
      <form.Field name="category">
        {(f) => (
          <Field label="Category" error={fieldError(f.state.meta)}>
            <Input
              list="category-hints"
              placeholder="Optional: pick or type new"
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
            <datalist id="category-hints">
              {categories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </Field>
        )}
      </form.Field>
      <form.Field name="name">
        {(f) => (
          <Field label="Name" error={fieldError(f.state.meta)}>
            <Input
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </Field>
        )}
      </form.Field>
      <form.Field name="amount">
        {(f) => (
          <Field label="Amount (UAH)" error={fieldError(f.state.meta)}>
            <Input
              inputMode="decimal"
              value={f.state.value}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.type}>
        {(type) => (
          <form.Field name="budgetId">
            {(f) => (
              <div className="col-span-full sm:col-span-5">
                <Field label="Budget item (optional)">
                  <Select
                    value={f.state.value}
                    disabled={type === 'income'}
                    onBlur={f.handleBlur}
                    onChange={(e) => {
                      f.handleChange(e.target.value);
                      chooseBudget(e.target.value);
                    }}
                  >
                    <option value="">
                      {type === 'income'
                        ? 'Only expenses can count toward a budget'
                        : 'None (counted by category)'}
                    </option>
                    {type === 'expense' &&
                      budgets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.goal} ({PRIORITY_LABELS[b.priority]})
                        </option>
                      ))}
                  </Select>
                </Field>
              </div>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <div className="col-span-full flex items-end sm:col-span-1">
        <Button className="w-full" disabled={create.isPending}>
          Add
        </Button>
      </div>
      {create.error && (
        <p className="col-span-full text-sm text-red-600">
          {create.error.message}
        </p>
      )}
    </form>
  );
}
