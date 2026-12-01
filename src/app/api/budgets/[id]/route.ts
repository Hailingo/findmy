import { NextResponse } from 'next/server';
import { z } from 'zod';
import { updateBudgetSchema } from '@/features/budgets/schemas';
import {
  deleteBudget,
  updateBudget,
} from '@/features/budgets/server/budgets-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const PUT = handle(
  async (req: Request, ctx: RouteContext<'/api/budgets/[id]'>) => {
    const user = await requireUser();
    const id = z.uuid().parse((await ctx.params).id);
    const input = updateBudgetSchema.parse(await req.json());
    const result = await updateBudget(user.id, id, input);
    if (result.ok) return NextResponse.json(result.budget);
    return jsonError(
      result.reason === 'category' ? 'Category not found' : 'Budget not found',
      404,
    );
  },
);

export const DELETE = handle(
  async (_req: Request, ctx: RouteContext<'/api/budgets/[id]'>) => {
    const user = await requireUser();
    const id = z.uuid().parse((await ctx.params).id);
    const deleted = await deleteBudget(user.id, id);
    return deleted
      ? NextResponse.json({ ok: true })
      : jsonError('Budget not found', 404);
  },
);
