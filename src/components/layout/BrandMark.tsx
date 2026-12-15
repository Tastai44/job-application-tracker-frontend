import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { APP_NAME } from '@/config/app';

/** Logo tile plus app name; the name hides when the sidebar is collapsed. */
export function BrandMark({ showName = true }: { showName?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <Box
        component="svg"
        viewBox="0 0 32 32"
        aria-hidden
        sx={{ width: 28, height: 28, flexShrink: 0, color: 'primary.main' }}
      >
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <path
          d="M10 12.5a2.5 2.5 0 0 1 2.5-2.5h7a2.5 2.5 0 0 1 2.5 2.5V22a1 1 0 0 1-1.5.87L16 20.2l-4.5 2.67A1 1 0 0 1 10 22z"
          fill="#fff"
        />
      </Box>
      {showName && (
        <Typography component="span" sx={{ fontWeight: 650, fontSize: '0.9375rem', whiteSpace: 'nowrap' }}>
          {APP_NAME}
        </Typography>
      )}
    </Box>
  );
}
