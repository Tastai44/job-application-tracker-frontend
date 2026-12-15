import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Menu as MenuIcon } from 'lucide-react';

import { ThemeModeMenu } from '@/components/common/ThemeModeControls';

import { GlobalSearch } from './GlobalSearch';
import { UserMenu } from './UserMenu';

interface TopbarProps {
  title: string | undefined;
  /** Mobile only: opens the navigation drawer. */
  onOpenNavigation?: () => void;
  navigationOpen?: boolean;
  navigationId?: string;
  /** A route is loading (lazy page code or, later, loader data). */
  busy?: boolean;
}

/**
 * Page title on the left; application search and global actions (theme, account menu) on the right. There is no
 * notifications area because the backend has no notifications.
 */
export function Topbar({ title, onOpenNavigation, navigationOpen, navigationId, busy = false }: TopbarProps) {
  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Toolbar variant="dense" sx={{ minHeight: 56, gap: 1, px: { xs: 1.5, sm: 2.5 } }}>
        {onOpenNavigation && (
          <IconButton
            edge="start"
            onClick={onOpenNavigation}
            aria-label="Open navigation"
            aria-controls={navigationId}
            aria-expanded={navigationOpen}
          >
            <MenuIcon size={20} aria-hidden />
          </IconButton>
        )}
        {/* The page's own <h1> is in its PageHeader; this is a visual label of where you are. */}
        <Typography component="p" noWrap sx={{ fontWeight: 600, fontSize: '0.9375rem', minWidth: 0 }}>
          {title}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <GlobalSearch />
        <ThemeModeMenu />
        <UserMenu />
      </Toolbar>
      {busy && (
        <LinearProgress
          aria-label="Loading page"
          sx={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 2 }}
        />
      )}
    </AppBar>
  );
}
