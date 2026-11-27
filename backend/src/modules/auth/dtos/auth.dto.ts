import { z } from 'zod';

const passwordSchema = z
  .string()
  .regex(/^.{1,128}$/su, 'Use a password of 1–128 characters');

export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: passwordSchema,
});

export const signUpSchema = signInSchema.extend({
  name: z
    .string()
    .trim()
    .regex(/^.{3,100}$/su, 'Use a name of 3–100 characters'),
  password: passwordSchema
    .regex(/^.{8,}$/su, 'Use at least 8 characters')
    .regex(/\p{L}/u, 'Include at least one letter')
    .regex(/\p{Nd}/u, 'Include at least one number')
    .regex(/[\p{P}\p{S}]/u, 'Include at least one special character'),
});

export type SignInDto = z.infer<typeof signInSchema>;
export type SignUpDto = z.infer<typeof signUpSchema>;
