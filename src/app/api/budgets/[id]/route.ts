import { NextResponse } from 'next/server';
import { z } from 'zod';
import { deleteBudget } from '@/features/budgets/server/budgets-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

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
