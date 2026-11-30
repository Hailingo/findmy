import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const GET = handle(async () => {
  const user = await getCurrentUser();
  if (!user) return jsonError('Unauthorized', 401);
  return NextResponse.json({ email: user.email });
});
