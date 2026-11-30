'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useCategories } from '@/features/categories';
import { Field } from '@/ui/field';
import { Input } from '@/ui/input';
import { Select } from '@/ui/select';
import type { StatsDto } from '@/shared/types/transaction';
import { api } from '@/shared/utils/fetcher';
import { MONTHS } from '@/shared/utils/format';
import { Breakdown } from './breakdown';
import { StatTile } from './stat-tile';

export function StatsPanel() {
  const { data: categories = [] } = useCategories();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState('');
  const [category, setCategory] = useState('');

  const { data } = useQuery({
    queryKey: ['stats', year, month, category],
    queryFn: () => {
      const params = new URLSearchParams({ year: String(year) });
      if (month) params.set('month', month);
      if (category) params.set('category', category);
      return api<StatsDto>(`/api/stats?${params}`);
    },
  });

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-semibold">Statistics</h2>

      <div className="grid grid-cols-3 gap-3">
        <Field label="Year">
          <Input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </Field>
        <Field label="Month">
          <Select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">All</option>
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All</option>
            {categories.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <StatTile label="Income" value={data.totals.income} tone="income" />
            <StatTile
              label="Expenses"
              value={data.totals.expense}
              tone="expense"
            />
          </div>

          <Breakdown
            title={
              month
                ? `By category · ${MONTHS[Number(month) - 1]}`
                : 'By category'
            }
            rows={data.byCategory.map((r) => ({
              ...r,
              label: r.category ?? 'Uncategorized',
            }))}
          />
          <Breakdown
            title={category ? `By month · ${category}` : 'By month'}
            rows={data.byMonth.map((r) => ({
              label: MONTHS[r.month - 1],
              ...r,
            }))}
          />
        </>
      )}
    </section>
  );
}
