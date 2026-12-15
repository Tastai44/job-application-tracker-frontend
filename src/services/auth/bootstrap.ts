import type { Dispatch } from '@reduxjs/toolkit';

import { type AuthState, sessionEnded, sessionRestoreRetried } from './authSlice';
import { refreshSession } from './session';
import { subscribeToSessionEvents } from './tabSync';

interface SessionStore {
  dispatch: Dispatch;
  getState: () => { auth: AuthState };
}

/** Asks the API whether the refresh cookie still holds a session. Used on startup and by the gate's retry. */
export function restoreSession(dispatch: Dispatch) {
  dispatch(sessionRestoreRetried());
  return refreshSession(dispatch, { restoring: true });
}

/**
 * Starts the session for a freshly loaded page: restores it from the refresh cookie and follows sign-ins and
 * sign-outs in other tabs. Returns a cleanup function.
 */
export function startSession(store: SessionStore): () => void {
  void restoreSession(store.dispatch);

  return subscribeToSessionEvents((event) => {
    const { status } = store.getState().auth;
    if (event === 'signedOut' && status === 'authenticated') {
      store.dispatch(sessionEnded({ reason: 'signedOut' }));
    } else if (event === 'signedIn' && status !== 'authenticated') {
      // Quietly: if it fails, this tab simply stays signed out (no expiry notice, no broadcast).
      void refreshSession(store.dispatch, { restoring: true });
    }
  });
}
