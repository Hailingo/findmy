import { NextResponse } from 'next/server';
import { destroySession } from '@/shared/auth/session';
import { handle } from '@/shared/utils/api';

export const POST = handle(async () => {
  await destroySession();
  return NextResponse.json({ ok: true });
});
