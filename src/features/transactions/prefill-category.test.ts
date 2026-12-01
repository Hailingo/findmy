import { describe, expect, it } from 'vitest';
import { prefillCategory } from './prefill-category';

describe('prefillCategory', () => {
  it('fills the category of the chosen budget into an empty field', () => {
    expect(
      prefillCategory({
        current: '',
        lastPrefilled: undefined,
        budgetCategory: 'Home',
      }),
    ).toBe('Home');
  });

  it('updates a category that an earlier choice filled in', () => {
    // Picked the Home budget, then switched to the Transport one.
    expect(
      prefillCategory({
        current: 'Home',
        lastPrefilled: 'Home',
        budgetCategory: 'Transport',
      }),
    ).toBe('Transport');
  });

  it('never overwrites a category the user typed', () => {
    expect(
      prefillCategory({
        current: 'Cinema',
        lastPrefilled: undefined,
        budgetCategory: 'Home',
      }),
    ).toBeUndefined();
    // Typed over an earlier prefill.
    expect(
      prefillCategory({
        current: 'Cinema',
        lastPrefilled: 'Home',
        budgetCategory: 'Transport',
      }),
    ).toBeUndefined();
  });

  it('changes nothing for a budget without a category', () => {
    expect(
      prefillCategory({
        current: '',
        lastPrefilled: undefined,
        budgetCategory: null,
      }),
    ).toBeUndefined();
    expect(
      prefillCategory({
        current: 'Home',
        lastPrefilled: 'Home',
        budgetCategory: null,
      }),
    ).toBeUndefined();
  });

  it('changes nothing when the category already matches', () => {
    expect(
      prefillCategory({
        current: 'Home',
        lastPrefilled: undefined,
        budgetCategory: 'Home',
      }),
    ).toBeUndefined();
  });
});
