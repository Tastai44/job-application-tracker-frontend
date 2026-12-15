import { describe, expect, it, vi } from 'vitest';

import { applyServerErrors, formErrorMessage } from './serverFormErrors';

const validation = (errors: Record<string, string[]>) => ({
  status: 400,
  data: { title: 'One or more validation errors occurred.', status: 400, errors },
});

describe('applyServerErrors', () => {
  it('puts field errors on matching fields and focuses the first', () => {
    const setError = vi.fn();

    const left = applyServerErrors(
      validation({ password: ['Too short.', 'Needs a digit.'], email: ['Taken.'] }),
      setError,
      ['email', 'password'],
    );

    expect(left).toBeNull();
    expect(setError).toHaveBeenCalledWith(
      'password',
      { type: 'server', message: 'Too short. Needs a digit.' },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenCalledWith(
      'email',
      { type: 'server', message: 'Taken.' },
      { shouldFocus: false },
    );
  });

  it('returns the error when a field is unknown to the form', () => {
    const left = applyServerErrors(validation({ other: ['Nope.'] }), vi.fn(), ['email']);

    expect(left?.kind).toBe('validation');
  });

  it('returns non-validation errors for a form-level message', () => {
    const left = applyServerErrors(
      { status: 401, data: { status: 401, detail: 'Invalid email or password.' } },
      vi.fn(),
      ['email'],
    );

    expect(left?.message).toBe('Invalid email or password.');
  });
});

describe('formErrorMessage', () => {
  it('adds the wait to rate-limit messages', () => {
    const left = applyServerErrors(
      { status: 429, data: { status: 429, retryAfterSeconds: 42 } },
      vi.fn(),
      [],
    );

    expect(left && formErrorMessage(left)).toBe('Too many attempts. Please try again in 42 seconds.');
  });
});

describe('applyServerErrors aliases', () => {
  it('maps nested API keys onto differently named fields', () => {
    const setError = vi.fn();

    const left = applyServerErrors(validation({ 'salary.min': ['Too low.'] }), setError, ['jobTitle'], {
      'salary.min': 'salaryMin',
    });

    expect(left).toBeNull();
    expect(setError).toHaveBeenCalledWith(
      'salaryMin',
      { type: 'server', message: 'Too low.' },
      { shouldFocus: true },
    );
  });
});
