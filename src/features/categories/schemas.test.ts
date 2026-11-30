import { describe, expect, it } from 'vitest';
import { createCategorySchema } from './schemas';

describe('createCategorySchema', () => {
  it('accepts and trims a name', () => {
    expect(createCategorySchema.parse({ name: '  Groceries ' }).name).toBe(
      'Groceries',
    );
  });

  it.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['too long', 'x'.repeat(65)],
  ])('rejects a name that is %s', (_label, name) => {
    expect(createCategorySchema.safeParse({ name }).success).toBe(false);
  });
});
