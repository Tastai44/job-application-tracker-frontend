import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthResponse, UserDto } from '@/services/api/apiTypes';

/**
 * - `unknown`: on startup, until the first refresh says whether the refresh cookie still holds a session.
 * - `authenticated`: an access token is held in memory.
 * - `anonymous`: no session; protected routes redirect to the login page.
 */
export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

/** Why the last session ended; the login page explains `expired`, and `signedOut` returns to a clean login. */
export type SessionEndReason = 'expired' | 'signedOut';

export interface AuthState {
  status: SessionStatus;
  /**
   * The short-lived access token. Kept in memory only: never written to localStorage or sessionStorage, so it is
   * gone when the tab closes. The long-lived refresh token is an HttpOnly cookie that scripts can't read at all.
   */
  accessToken: string | null;
  expiresAtUtc: string | null;
  user: UserDto | null;
  endReason: SessionEndReason | null;
  /** Restoring the session on startup failed for a reason other than "no session" (e.g. the API is down). */
  restoreFailed: boolean;
}

export const initialAuthState: AuthState = {
  status: 'unknown',
  accessToken: null,
  expiresAtUtc: null,
  user: null,
  endReason: null,
  restoreFailed: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    /** After register, login or refresh. */
    sessionStarted(state, { payload }: PayloadAction<AuthResponse>) {
      state.status = 'authenticated';
      state.accessToken = payload.accessToken;
      state.expiresAtUtc = payload.expiresAtUtc;
      state.user = payload.user;
      state.endReason = null;
      state.restoreFailed = false;
    },
    /** The session is over: signed out, or the refresh token was rejected. Also clears the API cache (store.ts). */
    sessionEnded(_state, { payload }: PayloadAction<{ reason: SessionEndReason | null }>) {
      return { ...initialAuthState, status: 'anonymous', endReason: payload.reason };
    },
    /** Startup restore couldn't reach the API; the session gate offers a retry. */
    sessionRestoreFailed(state) {
      state.restoreFailed = true;
    },
    sessionRestoreRetried(state) {
      state.restoreFailed = false;
    },
  },
});

export const { sessionStarted, sessionEnded, sessionRestoreFailed, sessionRestoreRetried } =
  authSlice.actions;
export const authReducer = authSlice.reducer;

/** Selectors take the minimal state shape, so this module doesn't depend on the store (no import cycle). */
interface WithAuth {
  auth: AuthState;
}
export const selectAuth = (state: WithAuth) => state.auth;
export const selectAccessToken = (state: WithAuth) => state.auth.accessToken;
export const selectSessionStatus = (state: WithAuth) => state.auth.status;
export const selectCurrentUser = (state: WithAuth) => state.auth.user;

/** A preloaded signed-in state, for tests and stories. */
export function authenticatedState(auth: AuthResponse): AuthState {
  return authReducer(initialAuthState, sessionStarted(auth));
}
