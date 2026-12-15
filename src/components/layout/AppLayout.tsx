import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import { Outlet, useNavigation } from 'react-router';

import { isBoolean, useLocalStorageState } from '@/hooks/useLocalStorageState';
import { usePageTitle } from '@/hooks/usePageTitle';

import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const SIDEBAR_WIDTH = 240;
export const SIDEBAR_COLLAPSED_WIDTH = 68;
const SIDEBAR_COLLAPSED_KEY = 'jat-sidebar-collapsed';
const MOBILE_NAV_ID = 'mobile-navigation';

/**
 * The authenticated application shell.
 * - md and up (≥900px): permanent sidebar, collapsible to an icon rail; the choice is remembered.
 * - below md (phones, portrait tablets): the sidebar becomes a drawer opened from the top bar.
 */
export function AppLayout() {
  const theme = useTheme();
  // noSsr: this is a client-only app, so read the real viewport on the first render instead of flashing mobile.
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const [collapsed, setCollapsed] = useLocalStorageState(SIDEBAR_COLLAPSED_KEY, false, isBoolean);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigation = useNavigation();

  const pageTitle = usePageTitle();

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -48,
          zIndex: theme.zIndex.tooltip,
          px: 2,
          py: 1,
          borderRadius: 1,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          textDecoration: 'none',
          '&:focus': { top: 8 },
        }}
      >
        Skip to main content
      </Box>

      {isDesktop ? (
        <Drawer
          variant="permanent"
          sx={{
            width: sidebarWidth,
            flexShrink: 0,
            transition: theme.transitions.create('width', { duration: theme.transitions.duration.shorter }),
            '& .MuiDrawer-paper': {
              width: sidebarWidth,
              overflowX: 'hidden',
              boxSizing: 'border-box',
              transition: theme.transitions.create('width', { duration: theme.transitions.duration.shorter }),
            },
          }}
        >
          <Sidebar
            collapsed={collapsed}
            onToggleCollapsed={() => {
              setCollapsed((previous) => !previous);
            }}
          />
        </Drawer>
      ) : (
        <Drawer
          id={MOBILE_NAV_ID}
          variant="temporary"
          open={mobileOpen}
          onClose={() => {
            setMobileOpen(false);
          }}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, boxSizing: 'border-box' } }}
        >
          <Sidebar
            onNavigate={() => {
              setMobileOpen(false);
            }}
          />
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Topbar
          title={pageTitle}
          busy={navigation.state === 'loading'}
          {...(isDesktop
            ? {}
            : {
                onOpenNavigation: () => {
                  setMobileOpen(true);
                },
                navigationOpen: mobileOpen,
                navigationId: MOBILE_NAV_ID,
              })}
        />
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: 1280,
            mx: 'auto',
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 2.5, md: 3.5 },
            outline: 'none',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
