import { describe, expect, it } from 'vitest';

import { makeStore } from '@/app/store';
import { jsonResponse, mockFetch, requestedUrl } from '@/test/renderWithProviders';

import { baseApi } from './baseApi';
import { toApiError } from './errors';

const probeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    probe: build.query<unknown, Record<string, unknown>>({
      query: (params) => ({ url: '/api/probe', params }),
    }),
  }),
});

describe('baseApi', () => {
  it('sends array query parameters as repeated keys', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    const store = makeStore();

    await store.dispatch(probeApi.endpoints.probe.initiate({ status: ['Applied', 'Offer'], search: '' }));

    const url = requestedUrl(fetchMock);
    expect(url.pathname).toBe('/api/probe');
    expect(url.searchParams.getAll('status')).toEqual(['Applied', 'Offer']);
    expect(url.searchParams.has('search')).toBe(false);
  });

  it('exposes Retry-After from 429 responses to toApiError', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(
      jsonResponse(
        { title: 'Too many requests.', status: 429, detail: 'Too many sign-in attempts from this address.' },
        { status: 429, headers: { 'Retry-After': '37' } },
      ),
    );
    const store = makeStore();

    const result = await store.dispatch(probeApi.endpoints.probe.initiate({ attempt: 1 }));
    const error = toApiError(result.error);

    expect(error.kind).toBe('rateLimited');
    expect(error.retryAfterSeconds).toBe(37);
    expect(error.message).toBe('Too many sign-in attempts from this address.');
  });
});
