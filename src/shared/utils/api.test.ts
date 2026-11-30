import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

vi.mock('@/shared/auth/session', () => ({
  UnauthorizedError: class UnauthorizedError extends Error {},
}));

import { UnauthorizedError } from '@/shared/auth/session';
import { handle } from './api';

describe('handle', () => {
  it('passes a successful response through', async () => {
    const res = await handle(async () => Response.json({ ok: true }))();
    expect(res.status).toBe(200);
  });

  it('maps UnauthorizedError to 401', async () => {
    const res = await handle(async () => {
      throw new UnauthorizedError();
    })();
    expect(res.status).toBe(401);
  });

  it('maps validation errors to 400', async () => {
    const res = await handle(async () => {
      z.object({ a: z.string() }).parse({});
      return Response.json({});
    })();
    expect(res.status).toBe(400);
  });

  it('rethrows unexpected errors', async () => {
    await expect(
      handle(async () => {
        throw new Error('boom');
      })(),
    ).rejects.toThrow('boom');
  });
});
