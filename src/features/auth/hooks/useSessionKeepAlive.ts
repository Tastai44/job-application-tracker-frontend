import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectAuth } from '@/services/auth/authSlice';
import { refreshSession } from '@/services/auth/session';

/** Renew this long before the access token expires, so requests rarely meet an expired token. */
export const REFRESH_AHEAD_MS = 60_000;

/**
 * Renews the access token shortly before it expires. Browsers may delay timers in background tabs; a request that
 * then meets an expired token is still renewed by the base query's 401 handling.
 */
export function useSessionKeepAlive() {
  const dispatch = useAppDispatch();
  const { status, expiresAtUtc } = useAppSelector(selectAuth);

  useEffect(() => {
    if (status !== 'authenticated' || !expiresAtUtc) return;
    const delay = Math.max(0, Date.parse(expiresAtUtc) - Date.now() - REFRESH_AHEAD_MS);
    const timer = setTimeout(() => {
      void refreshSession(dispatch);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [dispatch, status, expiresAtUtc]);
}
