import { NextResponse } from 'next/server';
import { z } from 'zod';
import { updateTransactionSchema } from '@/features/transactions/schemas';
import {
  deleteTransaction,
  updateTransaction,
} from '@/features/transactions/server/transactions-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const PUT = handle(
  async (req: Request, ctx: RouteContext<'/api/transactions/[id]'>) => {
    const user = await requireUser();
    const id = z.uuid().parse((await ctx.params).id);
    const input = updateTransactionSchema.parse(await req.json());
    const result = await updateTransaction(user.id, id, input);
    if (result.ok) return NextResponse.json(result.transaction);
    return jsonError(
      result.reason === 'budget' ? 'Budget not found' : 'Transaction not found',
      404,
    );
  },
);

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
