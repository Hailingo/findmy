import { describe, expect, it } from 'vitest';
import { budgetPeriodSchema, createBudgetSchema } from './schemas';

const valid = {
  goal: 'Keep groceries in check',
  priority: 'required',
  amount: 5000,
  categoryId: '3b3c8c36-f67d-4b0e-aa47-eaefd7b8ed19',
};

describe('createBudgetSchema', () => {
  it('accepts a goal with a category and an amount', () => {
    expect(createBudgetSchema.safeParse(valid).success).toBe(true);
  });

  it('allows the category to be omitted', () => {
    const { categoryId, ...withoutCategory } = valid;
    void categoryId;
    expect(createBudgetSchema.safeParse(withoutCategory).success).toBe(true);
  });

  it.each(['required', 'maybe', 'optional'])(
    'accepts priority %s',
    (priority) => {
      expect(createBudgetSchema.safeParse({ ...valid, priority }).success).toBe(
        true,
      );
    },
  );

  it('trims the goal', () => {
    expect(createBudgetSchema.parse({ ...valid, goal: '  Rent ' }).goal).toBe(
      'Rent',
    );
  });

  it.each([
    ['empty goal', { goal: '  ' }],
    ['too long goal', { goal: 'x'.repeat(256) }],
    ['unknown priority', { priority: 'urgent' }],
    ['missing priority', { priority: undefined }],
    ['zero amount', { amount: 0 }],
    ['negative amount', { amount: -10 }],
    ['non-uuid category', { categoryId: 'food' }],
  ])('rejects %s', (_label, patch) => {
    expect(createBudgetSchema.safeParse({ ...valid, ...patch }).success).toBe(
      false,
    );
  });
});

describe('budgetPeriodSchema', () => {
  it('coerces year and month from query strings', () => {
    expect(budgetPeriodSchema.parse({ year: '2026', month: '12' })).toEqual({
      year: 2026,
      month: 12,
    });
  });

  it.each([
    ['month 0', { year: '2026', month: '0' }],
    ['month 13', { year: '2026', month: '13' }],
    ['missing month', { year: '2026' }],
  ])('rejects %s', (_label, input) => {
    expect(budgetPeriodSchema.safeParse(input).success).toBe(false);
  });
});
