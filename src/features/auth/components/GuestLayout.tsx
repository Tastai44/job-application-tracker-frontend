import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { Navigate, Outlet, useSearchParams } from 'react-router';

import { useAppSelector } from '@/app/hooks';
import { ThemeModeMenu } from '@/components/common/ThemeModeControls';
import { BrandMark } from '@/components/layout/BrandMark';
import { usePageTitle } from '@/hooks/usePageTitle';
import { paths } from '@/routes/paths';
import { selectSessionStatus } from '@/services/auth/authSlice';

import { RETURN_TO_PARAM, safeReturnTo } from '../returnTo';

/**
 * Layout for the sign-in and register pages, which are for signed-out users only. Once a session exists (after
 * signing in here, or on arrival when already signed in) it moves on to `returnTo` or the dashboard.
 */
export function GuestLayout() {
  const status = useAppSelector(selectSessionStatus);
  const [searchParams] = useSearchParams();
  usePageTitle();

  if (status === 'authenticated') {
    return <Navigate to={safeReturnTo(searchParams.get(RETURN_TO_PARAM)) ?? paths.dashboard} replace />;
  }

  return (
    <Box
      sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}
    >
      <Box
        component="header"
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.5 }}
      >
        <BrandMark />
        <ThemeModeMenu />
      </Box>
      <Box
        component="main"
        id="main-content"
        sx={{
          flex: 1,
          display: 'grid',
          // Top-aligned on phones, where the keyboard takes the lower half; centred on larger screens.
          placeItems: { xs: 'start center', sm: 'center' },
          px: 2,
          pt: { xs: 2, sm: 0 },
          pb: { xs: 4, sm: 10 },
        }}
      >
        <Paper variant="outlined" sx={{ width: '100%', maxWidth: 420, p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
          <Outlet />
        </Paper>
      </Box>
    </Box>
  );
}
