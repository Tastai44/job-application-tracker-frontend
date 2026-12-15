import Box from '@mui/material/Box';
import { useState } from 'react';
import { Outlet } from 'react-router';

import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FullPageLoader } from '@/components/feedback/FullPageLoader';
import { selectAuth } from '@/services/auth/authSlice';
import { restoreSession } from '@/services/auth/bootstrap';

/** The error `ErrorState` shows when the startup session check couldn't reach the API. */
const NETWORK_ERROR = { status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' } as const;

/**
 * Root of the route tree. Until the startup refresh has said whether there is a session, nothing renders, so
 * protected pages never flash the login page (or the reverse) on reload.
 */
export function SessionGate() {
  const dispatch = useAppDispatch();
  const { status, restoreFailed } = useAppSelector(selectAuth);
  const [retrying, setRetrying] = useState(false);

  if (status !== 'unknown') return <Outlet />;
  if (!restoreFailed) return <FullPageLoader label="Checking your session…" />;

  const retry = () => {
    setRetrying(true);
    void restoreSession(dispatch).finally(() => {
      setRetrying(false);
    });
  };

  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <ErrorState error={NETWORK_ERROR} onRetry={retry} retrying={retrying} />
    </Box>
  );
}
