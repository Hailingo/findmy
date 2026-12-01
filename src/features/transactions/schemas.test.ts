import { describe, expect, it } from 'vitest';
import { createTransactionSchema } from './schemas';

const valid = {
  type: 'expense',
  name: 'Yogurt',
  amount: 57.4,
  date: '2025-10-06',
  category: 'Groceries',
};

describe('createTransactionSchema', () => {
  it('accepts a full transaction', () => {
    expect(createTransactionSchema.safeParse(valid).success).toBe(true);
  });

  it('allows the category to be omitted', () => {
    const { category, ...withoutCategory } = valid;
    void category;
    expect(createTransactionSchema.safeParse(withoutCategory).success).toBe(
      true,
    );
  });

  it('accepts an attached budget and allows omitting it', () => {
    const budgetId = '3b3c8c36-f67d-4b0e-aa47-eaefd7b8ed19';
    expect(
      createTransactionSchema.safeParse({ ...valid, budgetId }).success,
    ).toBe(true);
    expect(createTransactionSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a budget id that is not a uuid', () => {
    expect(
      createTransactionSchema.safeParse({ ...valid, budgetId: 'rent' }).success,
    ).toBe(false);
  });

  it('trims the category', () => {
    const parsed = createTransactionSchema.parse({
      ...valid,
      category: '  Groceries ',
    });
    expect(parsed.category).toBe('Groceries');
  });

  it.each([
    ['zero amount', { amount: 0 }],
    ['negative amount', { amount: -5 }],
    ['unknown type', { type: 'transfer' }],
    ['empty name', { name: '  ' }],
    ['malformed date', { date: '06.10.2025' }],
    ['too long category', { category: 'x'.repeat(65) }],
  ])('rejects %s', (_label, patch) => {
    expect(
      createTransactionSchema.safeParse({ ...valid, ...patch }).success,
    ).toBe(false);
  });
});
