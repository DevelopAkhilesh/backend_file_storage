import { z } from 'zod';
// using the zod for the type chekcing the data is correct or not
// register schema
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1).optional(),
});
// login schema
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});