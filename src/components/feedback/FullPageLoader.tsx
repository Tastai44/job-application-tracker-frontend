import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

import { visuallyHidden } from '@/utils/a11y';

/** Shown while the first route's code loads on a cold start. */
export function FullPageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box role="status" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
      <CircularProgress size={28} aria-hidden />
      <Box component="span" sx={visuallyHidden}>
        {label}
      </Box>
    </Box>
  );
}
