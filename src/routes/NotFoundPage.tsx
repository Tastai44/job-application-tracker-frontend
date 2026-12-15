import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';

import { paths } from './paths';

/** Rendered inside the app shell, so navigation stays available. */
export function NotFoundPage() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh', textAlign: 'center' }}>
      <Box>
        <Typography variant="overline" sx={{ color: 'text.secondary' }}>
          404
        </Typography>
        <Typography variant="h1" gutterBottom>
          Page not found
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          The page you're looking for doesn't exist or has moved.
        </Typography>
        <Button component={RouterLink} to={paths.dashboard} variant="contained">
          Go to dashboard
        </Button>
      </Box>
    </Box>
  );
}
