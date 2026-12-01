'use client';

import { useState } from 'react';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import { MONTHS } from '@/shared/utils/format';
import { useBudgets } from '../hooks/use-budgets';
import { BudgetForm } from './budget-form';
import { BudgetItem } from './budget-item';
import { ForecastCard } from './forecast-card';

export function BudgetsPanel() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const { data: budgets = [] } = useBudgets(year, month);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-semibold">Budget plan</h2>

      <BudgetForm />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Year">
          <Input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </Field>
        <Field label="Month">
          <Select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {budgets.length === 0 ? (
        <p className="text-sm text-neutral-500">
          No budgets yet. Set a monthly limit above to track your spending.
        </p>
      ) : (
        <ul className="flex flex-col">
          {budgets.map((b) => (
            <BudgetItem key={b.id} budget={b} />
          ))}
        </ul>
      )}

      <ForecastCard year={year} month={month} />
    </section>
  );
}
