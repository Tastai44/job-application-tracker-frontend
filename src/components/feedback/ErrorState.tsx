import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { type LucideIcon, RefreshCw, SearchX, ServerCrash, TriangleAlert, WifiOff } from 'lucide-react';

import { type ApiErrorKind, toApiError } from '@/services/api/errors';

const ICONS: Partial<Record<ApiErrorKind, LucideIcon>> = {
  network: WifiOff,
  unavailable: ServerCrash,
  server: ServerCrash,
  notFound: SearchX,
};

interface ErrorStateProps {
  /** Any error from an RTK Query hook (or elsewhere); it is normalized with `toApiError`. */
  error: unknown;
  /** Shows a "Try again" button, e.g. the hook's `refetch`. */
  onRetry?: () => void;
  /** Disables the retry button while a refetch is in flight. */
  retrying?: boolean;
  /** Overrides the default heading for the error kind. */
  title?: string;
}

/** In-place replacement for content that failed to load, so a failed request never leaves a blank area. */
export function ErrorState({ error, onRetry, retrying = false, title }: ErrorStateProps) {
  const apiError = toApiError(error);
  const Icon = ICONS[apiError.kind] ?? TriangleAlert;

  return (
    <Box
      role="alert"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 1,
        py: 6,
        px: 3,
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 44,
          height: 44,
          mb: 1,
          borderRadius: '50%',
          color: 'error.main',
          bgcolor: 'action.hover',
        }}
      >
        <Icon size={22} strokeWidth={1.75} />
      </Box>
      <Typography variant="h5" component="h2">
        {title ?? apiError.title}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 440 }}>
        {apiError.message}
      </Typography>
      {onRetry && (
        <Button
          variant="outlined"
          onClick={onRetry}
          loading={retrying}
          startIcon={<RefreshCw size={16} aria-hidden />}
          sx={{ mt: 1.5 }}
        >
          Try again
        </Button>
      )}
    </Box>
  );
}
