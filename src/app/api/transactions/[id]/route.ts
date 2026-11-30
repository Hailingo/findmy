import { NextResponse } from 'next/server';
import { z } from 'zod';
import { deleteTransaction } from '@/features/transactions/server/transactions-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const DELETE = handle(
  async (_req: Request, ctx: RouteContext<'/api/transactions/[id]'>) => {
    const user = await requireUser();
    const id = z.uuid().parse((await ctx.params).id);
    const deleted = await deleteTransaction(user.id, id);
    return deleted
      ? NextResponse.json({ ok: true })
      : jsonError('Transaction not found', 404);
  },
);
