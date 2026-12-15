import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { isRouteErrorResponse, Link as RouterLink, useRouteError } from 'react-router';

import { paths } from './paths';

/** A lazy page's code failed to download, typically because a new deployment replaced the old chunk files. */
function isChunkLoadError(error: unknown): boolean {
  return (
    error instanceof TypeError &&
    /dynamically imported module|Importing a module script failed/i.test(error.message)
  );
}

/**
 * Last-resort boundary for errors thrown while rendering a route, so a bug never leaves a blank screen.
 * Inside the shell it replaces only the page; if the shell itself fails, it replaces everything.
 * API failures are handled in place by each page (ErrorState) and should not reach this.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const staleVersion = isChunkLoadError(error);
  const detail = isRouteErrorResponse(error)
    ? `${String(error.status)} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null;

  return (
    <Box role="alert" sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh', p: 3 }}>
      <Box sx={{ maxWidth: 480, textAlign: 'center' }}>
        <Typography variant="h1" gutterBottom>
          {staleVersion ? 'A new version is available' : 'Something went wrong'}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          {staleVersion
            ? 'This page could not be loaded, usually because the app was updated. Reload to get the latest version.'
            : 'An unexpected error stopped this page from loading. Reloading usually fixes it.'}
        </Typography>
        {import.meta.env.DEV && detail && (
          <Typography
            component="pre"
            variant="caption"
            sx={{
              mb: 3,
              p: 1.5,
              bgcolor: 'action.hover',
              borderRadius: 1,
              whiteSpace: 'pre-wrap',
              textAlign: 'left',
            }}
          >
            {detail}
          </Typography>
        )}
        <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center' }}>
          <Button
            variant="contained"
            onClick={() => {
              window.location.reload();
            }}
          >
            Reload page
          </Button>
          <Button component={RouterLink} to={paths.dashboard} variant="outlined">
            Go to dashboard
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}
