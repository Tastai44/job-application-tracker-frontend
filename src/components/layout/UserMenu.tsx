import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { LogOut, Settings, UserRound } from 'lucide-react';
import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';

import { useAppSelector } from '@/app/hooks';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import { paths } from '@/routes/paths';
import { selectCurrentUser } from '@/services/auth/authSlice';

/** Top-bar account menu: who is signed in, links to the account pages, and Sign out. */
export function UserMenu() {
  const user = useAppSelector(selectCurrentUser);
  const { signOut, signingOut } = useSignOut();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();

  if (!user) return null;
  const initial = user.email.charAt(0).toUpperCase();
  const close = () => {
    setAnchor(null);
  };

  return (
    <>
      <IconButton
        onClick={(event) => {
          setAnchor(event.currentTarget);
        }}
        aria-label={`Account menu for ${user.email}`}
        aria-haspopup="menu"
        aria-controls={anchor ? menuId : undefined}
        aria-expanded={anchor ? true : undefined}
        size="small"
      >
        <Avatar sx={{ width: 30, height: 30, fontSize: '0.875rem', bgcolor: 'primary.main' }}>
          {initial}
        </Avatar>
      </IconButton>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 240, mt: 0.5 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Signed in as
          </Typography>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {user.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem component={RouterLink} to={paths.profile} onClick={close}>
          <ListItemIcon>
            <UserRound size={18} aria-hidden />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem component={RouterLink} to={paths.settings} onClick={close}>
          <ListItemIcon>
            <Settings size={18} aria-hidden />
          </ListItemIcon>
          Settings
        </MenuItem>
        <Divider />
        <MenuItem
          disabled={signingOut}
          onClick={() => {
            void signOut().finally(close);
          }}
        >
          <ListItemIcon>
            <LogOut size={18} aria-hidden />
          </ListItemIcon>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </MenuItem>
      </Menu>
    </>
  );
}
