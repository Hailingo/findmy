import { beforeEach, describe, expect, it, vi } from 'vitest';

const repo = vi.hoisted(() => ({
  delete: vi.fn(),
  find: vi.fn(),
}));

vi.mock('@/shared/db/data-source', () => ({
  getDb: async () => ({ getRepository: () => repo }),
}));

import { deleteCategory, listCategories } from './categories-service';

beforeEach(() => vi.clearAllMocks());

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
