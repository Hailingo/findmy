import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Required').max(64, 'At most 64 characters'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
