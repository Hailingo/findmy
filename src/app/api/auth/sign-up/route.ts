import { NextResponse } from 'next/server';
import { signUpSchema } from '@/features/auth/schemas';
import { signUp } from '@/features/auth/server/auth-service';
import { handle, jsonError } from '@/shared/utils/api';

export const POST = handle(async (req: Request) => {
  const input = signUpSchema.parse(await req.json());
  const result = await signUp(input);
  if (!result) return jsonError('Email is already registered', 409);
  return NextResponse.json(result);
});
