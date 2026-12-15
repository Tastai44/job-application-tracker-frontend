import { describe, expect, it } from 'vitest';

import { kindFromStatus, toApiError } from './errors';

describe('toApiError', () => {
  it('maps an ASP.NET Core validation problem to field errors', () => {
    const error = toApiError({
      status: 400,
      data: {
        title: 'One or more validation errors occurred.',
        status: 400,
        errors: { jobTitle: ["'Job Title' must not be empty."], 'salary.min': ['Must be at least 0.'] },
      },
    });

    expect(error.kind).toBe('validation');
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toEqual({
      jobTitle: ["'Job Title' must not be empty."],
      'salary.min': ['Must be at least 0.'],
    });
    expect(error.message).toBe('Some fields need your attention.');
  });

  it("prefers the backend's detail message for business conflicts", () => {
    const error = toApiError({
      status: 409,
      data: {
        title: 'Business rule conflict.',
        status: 409,
        detail: 'Cannot change status from Wishlist to Offer. Allowed: Applied, Withdrawn.',
      },
    });

    expect(error.kind).toBe('conflict');
    expect(error.message).toBe('Cannot change status from Wishlist to Offer. Allowed: Applied, Withdrawn.');
  });

  it('falls back to a friendly message when the problem has no detail', () => {
    const error = toApiError({ status: 401, data: { title: 'Unauthorized', status: 401 } });

    expect(error.kind).toBe('unauthorized');
    expect(error.message).toBe('Your session has expired. Please sign in again.');
  });

  it('carries Retry-After seconds for rate-limited requests', () => {
    const error = toApiError({ status: 429, data: { title: 'Too many requests.', retryAfterSeconds: 42 } });

    expect(error.kind).toBe('rateLimited');
    expect(error.retryAfterSeconds).toBe(42);
  });

  it('treats a failed fetch as a network error with no status', () => {
    const error = toApiError({ status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' });

    expect(error.kind).toBe('network');
    expect(error.status).toBeNull();
  });

  it('uses the original status of an unparseable body', () => {
    const error = toApiError({
      status: 'PARSING_ERROR',
      originalStatus: 502,
      data: '<html>',
      error: 'SyntaxError',
    });

    expect(error.kind).toBe('unavailable');
    expect(error.status).toBe(502);
  });

  it('ignores malformed error maps instead of throwing', () => {
    const error = toApiError({
      status: 400,
      data: { errors: { name: 'not-an-array', email: [1, 'Invalid email.'] } },
    });

    expect(error.fieldErrors).toEqual({ email: ['Invalid email.'] });
  });

  it('handles serialized (thrown) errors and unknown values', () => {
    expect(toApiError({ name: 'Error', message: 'Boom' }).message).toBe('Boom');
    expect(toApiError(undefined).kind).toBe('unknown');
  });
});

describe('kindFromStatus', () => {
  it.each([
    [400, 'validation'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'conflict'],
    [422, 'unprocessable'],
    [429, 'rateLimited'],
    [500, 'server'],
    [502, 'unavailable'],
    [503, 'unavailable'],
    [504, 'unavailable'],
    [418, 'unknown'],
  ] as const)('maps %i to %s', (status, kind) => {
    expect(kindFromStatus(status)).toBe(kind);
  });
});
