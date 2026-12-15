import { describe, expect, it } from 'vitest';

import { makeStore } from '@/app/store';
import { jsonResponse, makeTestStore, mockFetch, requestAt, testAuth } from '@/test/renderWithProviders';

import { refreshSession } from './session';

const unauthorized = () =>
  jsonResponse({ status: 401, detail: 'Your session has expired. Please sign in again.' }, { status: 401 });

describe('refreshSession', () => {
  it('posts to the refresh endpoint with the CSRF header and stores the new session', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(jsonResponse(testAuth({ accessToken: 'fresh' })));
    const store = makeStore();

    const outcome = await refreshSession(store.dispatch);

    const request = requestAt(fetchMock, 0);
    expect(new URL(request.url).pathname).toBe('/api/auth/refresh');
    expect(request.method).toBe('POST');
    expect(request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect(request.headers.has('Authorization')).toBe(false);
    expect(outcome).toBe('refreshed');
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', accessToken: 'fresh' });
  });

  it('shares one request between concurrent callers', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(jsonResponse(testAuth()));
    const store = makeStore();

    const outcomes = await Promise.all([
      refreshSession(store.dispatch),
      refreshSession(store.dispatch),
      refreshSession(store.dispatch),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(outcomes).toEqual(['refreshed', 'refreshed', 'refreshed']);
  });

  it('retries once after a 401, for a cookie another tab has just rotated', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(jsonResponse(testAuth()));
    const store = makeStore();

    const outcome = await refreshSession(store.dispatch, { retryDelayMs: 0 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(outcome).toBe('refreshed');
  });

  it('ends the session as expired when the refresh token is rejected', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(unauthorized());
    const store = makeTestStore();

    const outcome = await refreshSession(store.dispatch, { retryDelayMs: 0 });

    expect(outcome).toBe('rejected');
    expect(store.getState().auth).toMatchObject({
      status: 'anonymous',
      accessToken: null,
      endReason: 'expired',
    });
  });

  it('on startup, treats a rejected token as "no session" without an expiry notice', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(unauthorized());
    const store = makeStore();

    await refreshSession(store.dispatch, { restoring: true, retryDelayMs: 0 });

    expect(store.getState().auth).toMatchObject({ status: 'anonymous', endReason: null });
  });

  it('keeps the session when the API is unreachable, and flags a failed startup restore', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const signedIn = makeTestStore();
    const starting = makeStore();

    expect(await refreshSession(signedIn.dispatch)).toBe('failed');
    expect(signedIn.getState().auth.status).toBe('authenticated');

    expect(await refreshSession(starting.dispatch, { restoring: true })).toBe('failed');
    expect(starting.getState().auth).toMatchObject({ status: 'unknown', restoreFailed: true });
  });
});
