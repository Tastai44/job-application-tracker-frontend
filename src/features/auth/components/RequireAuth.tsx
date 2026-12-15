import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { useAppSelector } from '@/app/hooks';
import { paths } from '@/routes/paths';
import { selectAuth } from '@/services/auth/authSlice';

import { useSessionKeepAlive } from '../hooks/useSessionKeepAlive';
import { loginPathFor } from '../returnTo';

/**
 * Protects everything inside it. Without a session, sends the user to the login page with the requested page as
 * `returnTo`, except after an explicit sign-out, which starts over from a clean login page.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, endReason } = useAppSelector(selectAuth);
  const location = useLocation();
  useSessionKeepAlive();

  if (status !== 'authenticated') {
    const to = endReason === 'signedOut' ? paths.login : loginPathFor(location);
    return <Navigate to={to} replace />;
  }
  return children;
}
