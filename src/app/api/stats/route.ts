import { NextResponse } from 'next/server';
import { statsQuerySchema } from '@/features/stats/schemas';
import { getStats } from '@/features/stats/server/stats-service';
import { requireUser } from '@/shared/auth/session';
import { handle } from '@/shared/utils/api';

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(
    await getStats(user.id, statsQuerySchema.parse(params)),
  );
});
