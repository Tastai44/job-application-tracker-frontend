import { describe, expect, it } from 'vitest';

import { authApi } from '@/features/auth/api/authApi';
import { jsonResponse, makeTestStore, mockFetch, routeFetch, testAuth } from '@/test/renderWithProviders';

import { baseApi } from './baseApi';

const probeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    authProbe: build.query<{ ok: boolean }, number>({
      query: (n) => `/api/probe/${n}`,
    }),
  }),
});

const unauthorized = () => jsonResponse({ status: 401, title: 'Unauthorized.' }, { status: 401 });
const path = (request: Request) => new URL(request.url).pathname;

describe('authenticated requests', () => {
  it('send the in-memory access token as a bearer token', async () => {
    const fetchMock = mockFetch();
    let authorization: string | null = null;
    routeFetch(fetchMock, (request) => {
      authorization = request.headers.get('Authorization');
      return jsonResponse({ ok: true });
    });
    const store = makeTestStore();

    await store.dispatch(probeApi.endpoints.authProbe.initiate(1));

    expect(authorization).toBe('Bearer access-token-1');
  });

  it('on a 401, refresh the session once and retry with the new token', async () => {
    const fetchMock = mockFetch();
    const seen: string[] = [];
    routeFetch(fetchMock, (request) => {
      seen.push(`${request.method} ${path(request)} ${request.headers.get('Authorization') ?? '-'}`);
      if (path(request) === '/api/auth/refresh')
        return jsonResponse(testAuth({ accessToken: 'access-token-2' }));
      return request.headers.get('Authorization') === 'Bearer access-token-2'
        ? jsonResponse({ ok: true })
        : unauthorized();
    });
    const store = makeTestStore();

    const result = await store.dispatch(probeApi.endpoints.authProbe.initiate(1));

    expect(result.data).toEqual({ ok: true });
    expect(seen).toEqual([
      'GET /api/probe/1 Bearer access-token-1',
      'POST /api/auth/refresh -',
      'GET /api/probe/1 Bearer access-token-2',
    ]);
  });

  it('concurrent 401s share a single refresh', async () => {
    const fetchMock = mockFetch();
    let refreshes = 0;
    routeFetch(fetchMock, async (request) => {
      if (path(request) === '/api/auth/refresh') {
        refreshes += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return jsonResponse(testAuth({ accessToken: 'access-token-2' }));
      }
      return request.headers.get('Authorization') === 'Bearer access-token-2'
        ? jsonResponse({ ok: true })
        : unauthorized();
    });
    const store = makeTestStore();

    const results = await Promise.all(
      [1, 2, 3].map((n) => store.dispatch(probeApi.endpoints.authProbe.initiate(n))),
    );

    expect(refreshes).toBe(1);
    expect(results.map((r) => r.data)).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
  });

  it('when the refresh is rejected, end the session and clear cached data', async () => {
    const fetchMock = mockFetch();
    let probeCalls = 0;
    routeFetch(fetchMock, (request) => {
      if (path(request) === '/api/auth/refresh') return unauthorized();
      probeCalls += 1;
      return probeCalls === 1 ? jsonResponse({ ok: true }) : unauthorized();
    });
    const store = makeTestStore();
    await store.dispatch(probeApi.endpoints.authProbe.initiate(1));
    expect(store.getState().api.queries).not.toEqual({});

    const result = await store.dispatch(probeApi.endpoints.authProbe.initiate(2));

    // Ending the session resets the cache, which aborts this request; the guard then redirects to login.
    expect(result.error).toBeDefined();
    expect(store.getState().auth).toMatchObject({ status: 'anonymous', endReason: 'expired' });
    expect(store.getState().api.queries['authProbe(1)']).toBeUndefined();
  });

  it('a failed login does not try to refresh', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () =>
      jsonResponse({ status: 401, detail: 'Invalid email or password.' }, { status: 401 }),
    );
    const store = makeTestStore();

    await store.dispatch(authApi.endpoints.login.initiate({ email: 'a@b.co', password: 'x' }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.status).toBe('authenticated');
  });

  it('login starts the session; logout ends it only after the server confirms', async () => {
    const fetchMock = mockFetch();
    let logoutWorks = false;
    routeFetch(fetchMock, (request) => {
      if (path(request) === '/api/auth/login') return jsonResponse(testAuth({ accessToken: 'from-login' }));
      if (path(request) === '/api/auth/logout') {
        return logoutWorks ? new Response(null, { status: 204 }) : Promise.reject(new TypeError('offline'));
      }
      return jsonResponse({});
    });
    const store = makeTestStore({
      ...makeTestStore().getState().auth,
      status: 'anonymous',
      accessToken: null,
    });

    await store.dispatch(
      authApi.endpoints.login.initiate({ email: 'sam@example.com', password: 'Passw0rd!' }),
    );
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', accessToken: 'from-login' });

    await store.dispatch(authApi.endpoints.logout.initiate(undefined));
    expect(store.getState().auth.status).toBe('authenticated');

    logoutWorks = true;
    await store.dispatch(authApi.endpoints.logout.initiate(undefined));
    expect(store.getState().auth).toMatchObject({
      status: 'anonymous',
      accessToken: null,
      endReason: 'signedOut',
    });
  });
});
