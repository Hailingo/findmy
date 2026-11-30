import { z } from 'zod';

export const signUpSchema = z.object({
  email: z.email().max(255),
  password: z.string().min(8, 'At least 8 characters').max(128),
});

export const signInSchema = signUpSchema.extend({
  token: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
