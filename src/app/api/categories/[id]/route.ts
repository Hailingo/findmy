import { NextResponse } from 'next/server';
import { z } from 'zod';
import { deleteCategory } from '@/features/categories/server/categories-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const DELETE = handle(
  async (_req: Request, ctx: RouteContext<'/api/categories/[id]'>) => {
    const user = await requireUser();
    const id = z.uuid().parse((await ctx.params).id);
    const deleted = await deleteCategory(user.id, id);
    return deleted
      ? NextResponse.json({ ok: true })
      : jsonError('Category not found', 404);
  },
);
