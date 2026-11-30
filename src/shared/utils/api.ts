import { NextResponse } from 'next/server';
import { z } from 'zod';
import { UnauthorizedError } from '@/shared/auth/session';

export const jsonError = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

/** Wraps a route handler: maps auth and validation errors to HTTP responses. */
export function handle<A extends unknown[]>(
  fn: (...args: A) => Promise<Response>,
) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof UnauthorizedError) return jsonError('Unauthorized', 401);
      if (e instanceof z.ZodError) return jsonError('Invalid input', 400);
      throw e;
    }
  };
}
