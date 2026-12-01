import { NextResponse } from 'next/server';
import {
  budgetPeriodSchema,
  createBudgetSchema,
} from '@/features/budgets/schemas';
import {
  createBudget,
  listBudgetProgress,
} from '@/features/budgets/server/budgets-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(
    await listBudgetProgress(user.id, budgetPeriodSchema.parse(params)),
  );
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const input = createBudgetSchema.parse(await req.json());
  const budget = await createBudget(user.id, input);
  return budget
    ? NextResponse.json(budget, { status: 201 })
    : jsonError('Category not found', 404);
});
