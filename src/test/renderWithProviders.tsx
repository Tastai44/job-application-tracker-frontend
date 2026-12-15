import { render, type RenderOptions } from '@testing-library/react';
import { type ReactElement } from 'react';
import { createMemoryRouter, type RouteObject, RouterProvider } from 'react-router';
import { vi } from 'vitest';

import { AppProviders } from '@/app/providers';
import { type AppStore, makeStore } from '@/app/store';
import type { AuthResponse } from '@/services/api/apiTypes';
import { type AuthState, authenticatedState, initialAuthState } from '@/services/auth/authSlice';

export const TEST_USER = { id: '0b6f7c1e-8a41-4c3e-9f55-1d2e3a4b5c6d', email: 'sam@example.com' };

/** A signed-in session whose access token expires in 15 minutes. */
export function testAuth(overrides: Partial<AuthResponse> = {}): AuthResponse {
  return {
    accessToken: 'access-token-1',
    tokenType: 'Bearer',
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
    user: TEST_USER,
    ...overrides,
  };
}

export const anonymousState: AuthState = { ...initialAuthState, status: 'anonymous' };

/** A store with a session (signed in as TEST_USER by default). */
export function makeTestStore(auth: AuthState = authenticatedState(testAuth())) {
  return makeStore({ auth });
}

interface ProviderOptions extends Omit<RenderOptions, 'wrapper'> {
  /** Defaults to a store signed in as TEST_USER; pass `makeTestStore(anonymousState)` for a signed-out one. */
  store?: AppStore;
  /** Initial URL for the memory router. */
  route?: string;
}

/** Renders a route table with the app's real providers and an isolated store. */
export function renderRoutes(
  routes: RouteObject[],
  { store = makeTestStore(), route = '/', ...options }: ProviderOptions = {},
) {
  const router = createMemoryRouter(routes, { initialEntries: [route] });
  const result = render(
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>,
    options,
  );
  return { store, router, ...result };
}

/** Renders a single element inside the app's providers and a router. */
export function renderWithProviders(ui: ReactElement, options: ProviderOptions = {}) {
  return renderRoutes([{ path: '*', element: ui }], options);
}

/** JSON or problem+json response for stubbing `fetch`. */
export function jsonResponse(body: unknown, init: ResponseInit = {}) {
  const status = init.status ?? 200;
  const contentType = status >= 400 ? 'application/problem+json' : 'application/json';
  return new Response(JSON.stringify(body), {
    ...init,
    status,
    headers: { 'Content-Type': contentType, ...(init.headers as Record<string, string> | undefined) },
  });
}

/** Replaces global fetch with a mock; each test sets its responses. Restored automatically (restoreMocks). */
export function mockFetch() {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** The URL a mocked fetch was called with, as RTK Query passes a Request object. */
export function requestedUrl(fetchMock: ReturnType<typeof mockFetch>, callIndex = 0): URL {
  const input = fetchMock.mock.calls[callIndex]?.[0];
  if (input instanceof Request) return new URL(input.url);
  if (input instanceof URL) return input;
  if (typeof input === 'string') return new URL(input, window.location.origin);
  throw new Error(`fetch was not called ${callIndex + 1} time(s)`);
}

/** The Request a mocked fetch was called with (RTK Query and the session refresh both pass Request objects). */
export function requestAt(fetchMock: ReturnType<typeof mockFetch>, callIndex: number): Request {
  const input = fetchMock.mock.calls[callIndex]?.[0];
  if (input instanceof Request) return input;
  throw new Error(`fetch call ${callIndex + 1} did not receive a Request`);
}

/** A fetch mock that answers by method and path, so tests don't depend on call order. */
export function routeFetch(
  fetchMock: ReturnType<typeof mockFetch>,
  handler: (request: Request) => Response | Promise<Response>,
) {
  fetchMock.mockImplementation((input) =>
    Promise.resolve(handler(input instanceof Request ? input : new Request(input))),
  );
}

/** A paged list response, as the API's list endpoints return. */
export function pagedResponse(
  items: unknown[] = [],
  { page = 1, pageSize = 20, totalCount = items.length } = {},
) {
  return jsonResponse({
    items,
    page,
    pageSize,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    hasPreviousPage: page > 1,
    hasNextPage: page * pageSize < totalCount,
  });
}

/** The first of several matches, for when a page shows the same action twice (e.g. header and empty state). */
export function first<T>(elements: T[]): T {
  const [element] = elements;
  if (element === undefined) throw new Error('No matching element');
  return element;
}
