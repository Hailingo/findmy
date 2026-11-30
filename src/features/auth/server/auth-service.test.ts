import speakeasy from 'speakeasy';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/shared/db/entities/User';

// In-memory stand-in for the TypeORM user repository.
const store = vi.hoisted(() => ({ users: [] as Record<string, unknown>[] }));

vi.mock('@/shared/db/data-source', () => ({
  getDb: async () => ({
    getRepository: () => ({
      findOneBy: async ({ email }: { email: string }) =>
        store.users.find((u) => u.email === email) ?? null,
      update: async (id: string, patch: Record<string, unknown>) => {
        Object.assign(
          store.users.find((u) => u.id === id)!,
          patch,
        );
      },
      save: async (entity: Record<string, unknown>) => {
        const existing = store.users.find((u) => u.email === entity.email);
        if (existing) return Object.assign(existing, entity);
        // Column defaults that Postgres would apply on insert.
        const created = {
          id: `user-${store.users.length + 1}`,
          failedAttempts: 0,
          lockedUntil: null,
          ...entity,
        };
        store.users.push(created);
        return created;
      },
    }),
  }),
}));

// Real bcrypt is deliberately slow; the hashing itself is not under test.
vi.mock('bcryptjs', () => ({
  default: {
    hash: async (pw: string) => `hashed:${pw}`,
    compare: async (pw: string, hash: string) => hash === `hashed:${pw}`,
  },
}));

import { signIn, signUp } from './auth-service';

const EMAIL = 'user@example.com';
const PASSWORD = 'correct-horse';
const DAY = 24 * 60 * 60 * 1000;

const currentUser = () => store.users[0] as unknown as User;
const validCode = () =>
  speakeasy.totp({ secret: currentUser().totpSecret, encoding: 'base32' });

const attempt = (overrides: { password?: string; token?: string } = {}) =>
  signIn({
    email: EMAIL,
    password: overrides.password ?? PASSWORD,
    token: overrides.token ?? validCode(),
  });

beforeEach(async () => {
  store.users.length = 0;
  await signUp({ email: EMAIL, password: PASSWORD });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('signUp', () => {
  it('creates an unconfirmed user and returns a QR code and secret', async () => {
    store.users.length = 0;
    const result = await signUp({
      email: 'New@Example.com',
      password: PASSWORD,
    });

    expect(result?.qr).toMatch(/^data:image\/png;base64,/);
    expect(result?.secret).toBeTruthy();
    expect(currentUser()).toMatchObject({
      email: 'new@example.com',
      totpConfirmed: false,
    });
  });

  it('refuses an email that is already confirmed', async () => {
    await attempt();
    expect(await signUp({ email: EMAIL, password: 'another-pass' })).toBeNull();
  });

  it('lets an unconfirmed account be registered again with a new secret', async () => {
    const firstSecret = currentUser().totpSecret;
    await signUp({ email: EMAIL, password: 'another-pass' });

    expect(store.users).toHaveLength(1);
    expect(currentUser().totpSecret).not.toBe(firstSecret);
    expect(currentUser().passwordHash).toBe('hashed:another-pass');
  });
});

describe('signIn', () => {
  it('succeeds with the right password and code, confirming 2FA', async () => {
    const result = await attempt();

    expect(result.ok).toBe(true);
    expect(currentUser().totpConfirmed).toBe(true);
  });

  it('does not reveal whether the email exists', async () => {
    const result = await signIn({
      email: 'ghost@example.com',
      password: PASSWORD,
      token: '123456',
    });
    expect(result).toEqual({ ok: false, reason: 'invalid' });
  });

  it('counts a wrong password as a failed attempt', async () => {
    const result = await attempt({ password: 'wrong-password' });

    expect(result).toEqual({ ok: false, reason: 'invalid' });
    expect(currentUser().failedAttempts).toBe(1);
  });

  it('counts a wrong 2FA code as a failed attempt', async () => {
    const result = await attempt({ token: '000000' });

    expect(result).toEqual({ ok: false, reason: 'invalid' });
    expect(currentUser().failedAttempts).toBe(1);
  });

  it('locks the account for a day after three failures in a row', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    await attempt({ password: 'wrong-1' });
    await attempt({ token: '000000' });
    const third = await attempt({ password: 'wrong-3' });

    expect(third).toMatchObject({ ok: false, reason: 'locked' });
    expect(currentUser().lockedUntil?.getTime()).toBe(
      new Date('2026-01-02T00:00:00Z').getTime(),
    );
  });

  it('rejects a locked account even with correct credentials', async () => {
    for (let i = 0; i < 3; i++) await attempt({ password: 'wrong' });

    const result = await attempt();

    expect(result).toMatchObject({ ok: false, reason: 'locked' });
  });

  it('allows sign-in again once the lock has expired', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    for (let i = 0; i < 3; i++) await attempt({ password: 'wrong' });

    vi.setSystemTime(Date.now() + DAY + 1000);
    const result = await attempt();

    expect(result.ok).toBe(true);
    expect(currentUser().lockedUntil).toBeNull();
  });

  it('resets the failure counter after a successful sign-in', async () => {
    await attempt({ password: 'wrong' });
    await attempt({ password: 'wrong' });
    await attempt();

    expect(currentUser().failedAttempts).toBe(0);
  });
});
