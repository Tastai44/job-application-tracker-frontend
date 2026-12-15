import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';

import { env } from '@/config/env';
import { selectAccessToken } from '@/services/auth/authSlice';
import { refreshSession } from '@/services/auth/session';

import { toQueryString } from './queryString';

/**
 * Every cache tag used across features. Mutations invalidate these so lists, details and the dashboard refetch
 * after a change, instead of components refetching by hand.
 */
export const API_TAG_TYPES = [
  'CurrentUser',
  'Company',
  'Application',
  'Interview',
  'Note',
  'Dashboard',
] as const;
export type ApiTagType = (typeof API_TAG_TYPES)[number];

type AppBaseQuery = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError, object, FetchBaseQueryMeta>;

const rawBaseQuery = fetchBaseQuery({
  // Empty string = same origin (the Vite proxy in development). See .env.example.
  baseUrl: env.apiBaseUrl,
  paramsSerializer: toQueryString,
  prepareHeaders: (headers, { getState }) => {
    const token = selectAccessToken(getState() as Parameters<typeof selectAccessToken>[0]);
    if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

/**
 * Auth endpoints whose 401 means "wrong credentials" or "no session", not "access token expired", so they must
 * not trigger a refresh.
 */
const NO_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
]);

/**
 * Sends the access token, and on a 401 renews it once with the refresh cookie and retries. If the session can't
 * be renewed, `refreshSession` ends it, which clears the cache and sends protected pages to the login page.
 */
const authenticatedBaseQuery: AppBaseQuery = async (args, api, extraOptions) => {
  const state = () => api.getState() as Parameters<typeof selectAccessToken>[0];
  const tokenUsed = selectAccessToken(state());
  const result = await rawBaseQuery(args, api, extraOptions);

  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status !== 401 || NO_REFRESH_PATHS.has(url)) return result;

  // Another request may have renewed the token while this one was in flight.
  const current = selectAccessToken(state());
  if (current && current !== tokenUsed) return rawBaseQuery(args, api, extraOptions);

  const outcome = await refreshSession(api.dispatch);
  return outcome === 'refreshed' ? rawBaseQuery(args, api, extraOptions) : result;
};

/**
 * Carries the `Retry-After` header of 429 responses into the error body, where `toApiError` can read it.
 * Headers are otherwise not visible to components.
 */
const baseQuery: AppBaseQuery = async (args, api, extraOptions) => {
  const result = await authenticatedBaseQuery(args, api, extraOptions);
  const { error } = result;

  if (error && typeof error.status === 'number') {
    const retryAfter = Number(result.meta?.response?.headers.get('Retry-After'));
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      const body = typeof error.data === 'object' && error.data !== null ? error.data : {};
      return { ...result, error: { status: error.status, data: { ...body, retryAfterSeconds: retryAfter } } };
    }
  }
  return result;
};

/**
 * The single RTK Query API slice. Features add their endpoints with `baseApi.injectEndpoints(...)` in their own
 * `api/` folder, so this file stays free of feature knowledge.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: API_TAG_TYPES,
  // Refetch stale data when the user returns to the tab or reconnects, but don't hammer the API.
  refetchOnFocus: true,
  refetchOnReconnect: true,
  keepUnusedDataFor: 60,
  endpoints: () => ({}),
});
