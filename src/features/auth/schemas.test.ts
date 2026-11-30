import { describe, expect, it } from 'vitest';
import { signInSchema, signUpSchema } from './schemas';

describe('signUpSchema', () => {
  it('accepts a valid email and password', () => {
    expect(
      signUpSchema.safeParse({ email: 'a@b.co', password: 'longenough' })
        .success,
    ).toBe(true);
  });

  it('rejects a short password and a bad email', () => {
    expect(
      signUpSchema.safeParse({ email: 'a@b.co', password: 'short' }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({ email: 'nope', password: 'longenough' }).success,
    ).toBe(false);
  });
});

describe('signInSchema', () => {
  const base = { email: 'a@b.co', password: 'longenough' };

  it('requires a 6-digit 2FA code', () => {
    expect(signInSchema.safeParse({ ...base, token: '123456' }).success).toBe(
      true,
    );
    for (const token of ['', '12345', '1234567', 'abcdef']) {
      expect(signInSchema.safeParse({ ...base, token }).success).toBe(false);
    }
  });
});
