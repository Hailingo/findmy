import { z } from 'zod';

export const statsQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12).optional(),
  category: z.string().trim().min(1).optional(),
});

export type StatsQuery = z.infer<typeof statsQuerySchema>;
