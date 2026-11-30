import { NextResponse } from 'next/server';
import { createCategorySchema } from '@/features/categories/schemas';
import {
  createCategory,
  listCategories,
} from '@/features/categories/server/categories-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const GET = handle(async () => {
  const user = await requireUser();
  return NextResponse.json(await listCategories(user.id));
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const { name } = createCategorySchema.parse(await req.json());
  const category = await createCategory(user.id, name);
  return category
    ? NextResponse.json(category, { status: 201 })
    : jsonError('Category already exists', 409);
});
