import { getDb } from '@/shared/db/data-source';
import { Category } from '@/shared/db/entities/Category';
import type { CategoryDto } from '@/shared/types/transaction';

export async function listCategories(userId: string): Promise<CategoryDto[]> {
  const db = await getDb();
  const rows = await db
    .getRepository(Category)
    .find({ where: { userId }, order: { name: 'ASC' } });
  return rows.map(({ id, name }) => ({ id, name }));
}

/** Finds the user's category by name (case-insensitive) or creates it. */
export async function findOrCreateCategory(userId: string, rawName: string) {
  const name = rawName.trim();
  const db = await getDb();
  const repo = db.getRepository(Category);

  const existing = await repo
    .createQueryBuilder('c')
    .where('c.userId = :userId AND lower(c.name) = lower(:name)', {
      userId,
      name,
    })
    .getOne();
  return existing ?? repo.save({ userId, name });
}

/** Deletes a category; its transactions stay and become uncategorized. */
export async function deleteCategory(userId: string, id: string) {
  const db = await getDb();
  const result = await db.getRepository(Category).delete({ id, userId });
  return (result.affected ?? 0) > 0;
}
