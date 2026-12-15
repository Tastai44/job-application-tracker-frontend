import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { toApiError } from '@/services/api/errors';
import { useGetApiHealthQuery } from '@/services/api/healthApi';

/** Shows whether the backend API (and its database) is reachable, with a retry when it isn't. */
export function ApiStatus() {
  const { isLoading, isFetching, isError, error, refetch } = useGetApiHealthQuery(undefined);

  if (isLoading) {
    return (
      <Stack direction="row" spacing={1.5} role="status" sx={{ alignItems: 'center' }}>
        <CircularProgress size={16} aria-hidden />
        <Typography variant="body2" color="text.secondary">
          Checking API connection…
        </Typography>
      </Stack>
    );
  }

  if (isError) {
    const apiError = toApiError(error);
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => void refetch()} disabled={isFetching}>
            Retry
          </Button>
        }
      >
        <strong>{apiError.title}.</strong> {apiError.message}
      </Alert>
    );
  }

  return (
    <Alert severity="success" role="status">
      API connected.
    </Alert>
  );
}
