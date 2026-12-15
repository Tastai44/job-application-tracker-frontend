import { z } from 'zod';

/** Mirrors the API's rules (FluentValidation + Identity options), so most mistakes are caught before a request. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const EMAIL_MAX = 256;

const email = z
  .string()
  .trim()
  .min(1, { error: 'Enter your email address.' })
  .max(EMAIL_MAX, { error: `Use at most ${EMAIL_MAX} characters.` })
  .pipe(z.email({ error: 'Enter a valid email address.' }));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Enter your password.' }),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const PASSWORD_RULES = `At least ${PASSWORD_MIN} characters, with an uppercase letter, a lowercase letter and a number.`;

export const registerSchema = z
  .object({
    email,
    password: z
      .string()
      .min(1, { error: 'Choose a password.' })
      .min(PASSWORD_MIN, { error: `Use at least ${PASSWORD_MIN} characters.` })
      .max(PASSWORD_MAX, { error: `Use at most ${PASSWORD_MAX} characters.` })
      .regex(/[a-z]/, { error: 'Include a lowercase letter.' })
      .regex(/[A-Z]/, { error: 'Include an uppercase letter.' })
      .regex(/\d/, { error: 'Include a number.' }),
    confirmPassword: z.string().min(1, { error: 'Enter the password again.' }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: "Passwords don't match.",
    path: ['confirmPassword'],
  });
export type RegisterValues = z.infer<typeof registerSchema>;
