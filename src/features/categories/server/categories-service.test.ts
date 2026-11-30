import { beforeEach, describe, expect, it, vi } from 'vitest';

const repo = vi.hoisted(() => {
  const qb = { where: vi.fn(), getOne: vi.fn() };
  qb.where.mockReturnValue(qb);
  return {
    qb,
    delete: vi.fn(),
    find: vi.fn(),
    save: vi.fn(),
    createQueryBuilder: vi.fn(() => qb),
  };
});

vi.mock('@/shared/db/data-source', () => ({
  getDb: async () => ({ getRepository: () => repo }),
}));

import {
  createCategory,
  deleteCategory,
  findOrCreateCategory,
  listCategories,
} from './categories-service';

beforeEach(() => {
  vi.clearAllMocks();
  repo.qb.where.mockReturnValue(repo.qb);
  repo.save.mockImplementation(async (v) => ({ id: 'new-id', ...v }));
});

describe('listCategories', () => {
  it('returns only id and name, scoped to the user', async () => {
    repo.find.mockResolvedValue([
      { id: 'c1', userId: 'u1', name: 'Food' },
      { id: 'c2', userId: 'u1', name: 'Rent' },
    ]);

    expect(await listCategories('u1')).toEqual([
      { id: 'c1', name: 'Food' },
      { id: 'c2', name: 'Rent' },
    ]);
    expect(repo.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1' } }),
    );
  });
});

describe('createCategory', () => {
  it('creates a trimmed category for the user', async () => {
    repo.qb.getOne.mockResolvedValue(null);

    const created = await createCategory('u1', '  Groceries ');

    expect(created).toEqual({ id: 'new-id', name: 'Groceries' });
    expect(repo.save).toHaveBeenCalledWith({ userId: 'u1', name: 'Groceries' });
  });

  it('checks for duplicates case-insensitively within the same user', async () => {
    repo.qb.getOne.mockResolvedValue(null);

    await createCategory('u1', 'Food');

    expect(repo.qb.where).toHaveBeenCalledWith(
      'c.userId = :userId AND lower(c.name) = lower(:name)',
      { userId: 'u1', name: 'Food' },
    );
  });

  it('returns null and saves nothing when the name already exists', async () => {
    repo.qb.getOne.mockResolvedValue({ id: 'c1', userId: 'u1', name: 'Food' });

    expect(await createCategory('u1', 'food')).toBeNull();
    expect(repo.save).not.toHaveBeenCalled();
  });
});

describe('findOrCreateCategory', () => {
  it('reuses an existing category instead of creating one', async () => {
    const existing = { id: 'c1', userId: 'u1', name: 'Food' };
    repo.qb.getOne.mockResolvedValue(existing);

    expect(await findOrCreateCategory('u1', 'FOOD')).toBe(existing);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('creates the category when it does not exist', async () => {
    repo.qb.getOne.mockResolvedValue(null);

    await findOrCreateCategory('u1', 'Travel');

    expect(repo.save).toHaveBeenCalledWith({ userId: 'u1', name: 'Travel' });
  });
});

describe('deleteCategory', () => {
  it("only deletes the caller's own category", async () => {
    repo.delete.mockResolvedValue({ affected: 1 });

    expect(await deleteCategory('u1', 'c1')).toBe(true);
    expect(repo.delete).toHaveBeenCalledWith({ id: 'c1', userId: 'u1' });
  });

  it('reports false when nothing was deleted', async () => {
    repo.delete.mockResolvedValue({ affected: 0 });

    expect(await deleteCategory('u1', 'missing')).toBe(false);
  });
});
