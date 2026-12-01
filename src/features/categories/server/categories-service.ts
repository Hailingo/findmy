import { getDb } from '@/shared/db/data-source';
import { TABLES } from '@/shared/db/tables';
import type { Category } from '@/shared/db/entities/Category';
import type { CategoryDto } from '@/shared/types/transaction';

export async function listCategories(userId: string): Promise<CategoryDto[]> {
  const db = await getDb();
  const rows = await db
    .getRepository<Category>(TABLES.categories)
    .find({ where: { userId }, order: { name: 'ASC' } });
  return rows.map(({ id, name }) => ({ id, name }));
}

/** The user's category with this name, ignoring case, or null. */
async function findByName(userId: string, name: string) {
  const db = await getDb();
  return db
    .getRepository<Category>(TABLES.categories)
    .createQueryBuilder('c')
    .where('c.userId = :userId AND lower(c.name) = lower(:name)', {
      userId,
      name,
    })
    .getOne();
}

/** Finds the user's category by name (case-insensitive) or creates it. */
export async function findOrCreateCategory(userId: string, rawName: string) {
  const name = rawName.trim();
  const existing = await findByName(userId, name);
  if (existing) return existing;

  const db = await getDb();
  return db.getRepository<Category>(TABLES.categories).save({ userId, name });
}

/** Creates a category; null if the user already has one with that name. */
export async function createCategory(
  userId: string,
  rawName: string,
): Promise<CategoryDto | null> {
  const name = rawName.trim();
  if (await findByName(userId, name)) return null;

  const db = await getDb();
  const saved = await db
    .getRepository<Category>(TABLES.categories)
    .save({ userId, name });
  return { id: saved.id, name: saved.name };
}

/** Deletes a category; its transactions stay and become uncategorized. */
export async function deleteCategory(userId: string, id: string) {
  const db = await getDb();
  const result = await db
    .getRepository<Category>(TABLES.categories)
    .delete({ id, userId });
  return (result.affected ?? 0) > 0;
}
