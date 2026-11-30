import { NextResponse } from 'next/server';
import { listCategories } from '@/features/categories/server/categories-service';
import { requireUser } from '@/shared/auth/session';
import { handle } from '@/shared/utils/api';

export const GET = handle(async () => {
  const user = await requireUser();
  return NextResponse.json(await listCategories(user.id));
});
