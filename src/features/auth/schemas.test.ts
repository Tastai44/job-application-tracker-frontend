import { describe, expect, it } from 'vitest';

import { loginSchema, registerSchema } from './schemas';

const issues = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => Object.fromEntries((result.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

describe('loginSchema', () => {
  it('trims the email', () => {
    expect(loginSchema.parse({ email: '  sam@example.com ', password: 'x' }).email).toBe('sam@example.com');
  });

  it('requires both fields', () => {
    expect(issues(loginSchema.safeParse({ email: '', password: '' }))).toEqual({
      email: 'Enter your email address.',
      password: 'Enter your password.',
    });
  });

  it('rejects malformed emails', () => {
    expect(issues(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }))).toEqual({
      email: 'Enter a valid email address.',
    });
  });
});

describe('registerSchema', () => {
  const valid = { email: 'sam@example.com', password: 'Passw0rdX', confirmPassword: 'Passw0rdX' };

  it('accepts a password that meets the API rules', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['Sh0rt', 'Use at least 8 characters.'],
    ['alllowercase1', 'Include an uppercase letter.'],
    ['ALLUPPERCASE1', 'Include a lowercase letter.'],
    ['NoDigitsHere', 'Include a number.'],
  ])('rejects %s', (password, message) => {
    expect(issues(registerSchema.safeParse({ ...valid, password, confirmPassword: password })).password).toBe(
      message,
    );
  });

  it('requires matching passwords', () => {
    expect(issues(registerSchema.safeParse({ ...valid, confirmPassword: 'Passw0rdY' }))).toEqual({
      confirmPassword: "Passwords don't match.",
    });
  });
});
