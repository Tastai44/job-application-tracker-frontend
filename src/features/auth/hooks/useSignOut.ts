import { useSnackbar } from 'notistack';
import { useCallback } from 'react';

import { toApiError } from '@/services/api/errors';

import { useLogoutMutation } from '../api/authApi';

/**
 * Signs out on the server, then locally (see `authApi.logout`). If the server can't be reached the user stays
 * signed in and is told why: ending only the local session would leave the refresh cookie behind.
 */
export function useSignOut() {
  const [logout, { isLoading }] = useLogoutMutation();
  const { enqueueSnackbar } = useSnackbar();

  const signOut = useCallback(async () => {
    try {
      await logout(undefined).unwrap();
    } catch (error) {
      enqueueSnackbar(`Couldn't sign out. ${toApiError(error).message}`, { variant: 'error' });
    }
  }, [logout, enqueueSnackbar]);

  return { signOut, signingOut: isLoading };
}
