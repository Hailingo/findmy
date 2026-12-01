'use client';

import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { CATEGORIES_KEY, useCategories } from '@/features/categories';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import { postJson } from '@/shared/utils/fetcher';
import { fieldError } from '@/shared/utils/form';
import { createTransactionSchema } from '../schemas';
import { TRANSACTIONS_KEY } from '../hooks/use-transactions';

// The form keeps the amount as text and an empty category as '';
// the API schema expects a number and an optional category.
const formSchema = createTransactionSchema.extend({
  amount: z.string().refine((v) => Number(v) > 0, 'Must be greater than 0'),
  category: z.string().trim().max(64),
});

const today = () => new Date().toISOString().slice(0, 10);

export function TransactionForm() {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();

  const create = useMutation({
    mutationFn: (v: z.infer<typeof formSchema>) =>
      postJson('/api/transactions', {
        ...v,
        amount: Number(v.amount),
        category: v.category || undefined,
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
      <div className="flex items-end">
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
