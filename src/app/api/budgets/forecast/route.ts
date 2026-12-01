import { NextResponse } from 'next/server';
import { budgetPeriodSchema } from '@/features/budgets/schemas';
import { getForecast } from '@/features/budgets/server/budgets-service';
import { requireUser } from '@/shared/auth/session';
import { handle } from '@/shared/utils/api';

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(
    await getForecast(user.id, budgetPeriodSchema.parse(params)),
  );
});
