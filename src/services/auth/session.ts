import type { Dispatch } from '@reduxjs/toolkit';

import { env } from '@/config/env';
import type { AuthResponse } from '@/services/api/apiTypes';

import { sessionEnded, sessionRestoreFailed, sessionStarted } from './authSlice';
import { broadcastSession } from './tabSync';

export const REFRESH_PATH = '/api/auth/refresh';

/** Required by the API on refresh: a cross-site page can't add it without a CORS preflight, which the API refuses. */
export const CSRF_HEADER = { 'X-Requested-With': 'XMLHttpRequest' } as const;

/**
 * - `refreshed`: a new access token is in the store.
 * - `rejected`: the session is over (the store now says `anonymous`).
 * - `failed`: the API couldn't be reached or errored; the session state is unchanged.
 */
export type RefreshOutcome = 'refreshed' | 'rejected' | 'failed';

interface RefreshOptions {
  /** Startup restore: a failure is recorded so the session gate can offer a retry. */
  restoring?: boolean;
  /**
   * Wait before the single retry after a 401. Another tab may have just rotated the shared cookie: the API then
   * answers 401 but leaves the cookie alone, and the retry carries the new one.
   */
  retryDelayMs?: number;
}

let inFlight: Promise<RefreshOutcome> | null = null;

/**
 * Exchanges the HttpOnly refresh cookie for a new access token. Concurrent callers share one request: refresh
 * tokens work once, so two parallel refreshes from this tab would trip the API's reuse detection.
 */
export function refreshSession(dispatch: Dispatch, options: RefreshOptions = {}) {
  inFlight ??= runRefresh(dispatch, options).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function runRefresh(
  dispatch: Dispatch,
  { restoring = false, retryDelayMs = 400 }: RefreshOptions,
): Promise<RefreshOutcome> {
  try {
    let response = await postRefresh();
    if (response.status === 401) {
      await delay(retryDelayMs);
      response = await postRefresh();
    }

    if (response.ok) {
      const auth = (await response.json()) as AuthResponse;
      dispatch(sessionStarted(auth));
      return 'refreshed';
    }
    if (response.status === 401) {
      // On startup there simply was no session, which isn't an "expiry" worth telling the user about.
      dispatch(sessionEnded({ reason: restoring ? null : 'expired' }));
      if (!restoring) broadcastSession('signedOut');
      return 'rejected';
    }
  } catch {
    // Network failure: fall through.
  }
  if (restoring) dispatch(sessionRestoreFailed());
  return 'failed';
}

function postRefresh() {
  return fetch(
    new Request(`${env.apiBaseUrl}${REFRESH_PATH}`, {
      method: 'POST',
      headers: CSRF_HEADER,
      // The cookie is first-party (same origin via the dev proxy or one production host).
      credentials: 'same-origin',
    }),
  );
}

function delay(ms: number) {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}
