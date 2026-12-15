import type { AuthResponse, LoginRequest, RegisterRequest, UserDto } from '@/services/api/apiTypes';
import { baseApi } from '@/services/api/baseApi';
import { sessionEnded, sessionStarted } from '@/services/auth/authSlice';
import { broadcastSession } from '@/services/auth/tabSync';

/**
 * Register and login return the access token (kept in memory) and set the HttpOnly refresh cookie. Refresh itself
 * is not an endpoint here: it runs outside RTK Query (`services/auth/session.ts`) so all callers can share one
 * request.
 */
export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({ url: '/api/auth/login', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (!data) return;
        dispatch(sessionStarted(data));
        broadcastSession('signedIn');
      },
    }),
    register: build.mutation<AuthResponse, RegisterRequest>({
      query: (body) => ({ url: '/api/auth/register', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (!data) return;
        dispatch(sessionStarted(data));
        broadcastSession('signedIn');
      },
    }),
    /**
     * Revokes the session on the server and clears the cookie. Only when that succeeds is the local session
     * ended: otherwise the cookie would survive and a reload would sign the user straight back in.
     */
    logout: build.mutation<null, undefined>({
      query: () => ({ url: '/api/auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const ok = await queryFulfilled.then(
          () => true,
          () => false,
        );
        if (!ok) return;
        dispatch(sessionEnded({ reason: 'signedOut' }));
        broadcastSession('signedOut');
      },
    }),
    getCurrentUser: build.query<UserDto, undefined>({
      query: () => '/api/auth/me',
      providesTags: ['CurrentUser'],
    }),
  }),
});

export const { useLoginMutation, useRegisterMutation, useLogoutMutation, useGetCurrentUserQuery } = authApi;
