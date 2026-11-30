import { NextResponse } from 'next/server';
import { signInSchema } from '@/features/auth/schemas';
import { signIn } from '@/features/auth/server/auth-service';
import { createSession } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const POST = handle(async (req: Request) => {
  const input = signInSchema.parse(await req.json());
  const result = await signIn(input);

  if (!result.ok) {
    return result.reason === 'locked'
      ? NextResponse.json(
          {
            error: 'Too many failed attempts. Account is locked for 24 hours.',
            lockedUntil: result.lockedUntil,
          },
          { status: 423 },
        )
      : jsonError('Invalid email, password or code', 401);
  }

  await createSession(result.user.id);
  return NextResponse.json({ email: result.user.email });
});
