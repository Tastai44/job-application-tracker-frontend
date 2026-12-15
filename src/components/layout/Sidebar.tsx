import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink } from 'react-router';

import { BrandMark } from './BrandMark';
import { type NavItem, primaryNavItems, secondaryNavItems } from './navItems';

interface SidebarProps {
  /** Icon-only rail (desktop). */
  collapsed?: boolean;
  /** Desktop only: shows the collapse/expand control. */
  onToggleCollapsed?: () => void;
  /** Mobile only: closes the drawer after a link is chosen. */
  onNavigate?: () => void;
}

export function Sidebar({ collapsed = false, onToggleCollapsed, onNavigate }: SidebarProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          height: 56,
          px: collapsed ? 0 : 2.25,
          justifyContent: collapsed ? 'center' : 'flex-start',
          flexShrink: 0,
        }}
      >
        <BrandMark showName={!collapsed} />
      </Box>

      <Box component="nav" aria-label="Main" sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', px: 1 }}>
        <NavList items={primaryNavItems} collapsed={collapsed} onNavigate={onNavigate} />
        <Divider sx={{ my: 1, mx: 1 }} />
        <NavList items={secondaryNavItems} collapsed={collapsed} onNavigate={onNavigate} />
      </Box>

      {onToggleCollapsed && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: collapsed ? 'center' : 'flex-end',
            p: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
            <IconButton
              onClick={onToggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              size="small"
            >
              {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Box>
  );
}

interface NavListProps {
  items: readonly NavItem[];
  collapsed: boolean;
  onNavigate?: (() => void) | undefined;
}

function NavList({ items, collapsed, onNavigate }: NavListProps) {
  return (
    <List disablePadding sx={{ display: 'grid', gap: 0.25 }}>
      {items.map(({ label, to, icon: Icon, end }) => {
        const link = (
          <ListItemButton
            component={NavLink}
            to={to}
            end={end}
            onClick={onNavigate}
            // When collapsed the visible label is gone, so the link needs an accessible name.
            aria-label={collapsed ? label : undefined}
            sx={{
              minHeight: 36,
              borderRadius: 1,
              px: collapsed ? 0 : 1.25,
              justifyContent: collapsed ? 'center' : 'flex-start',
              color: 'text.secondary',
              '&:hover': { color: 'text.primary' },
              '&.active': {
                color: 'primary.main',
                bgcolor: 'action.selected',
                '& .MuiListItemText-primary': { fontWeight: 600 },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 0, mr: collapsed ? 0 : 1.25, color: 'inherit' }}>
              <Icon size={18} strokeWidth={1.9} aria-hidden />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary={label}
                slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 500 } } }}
              />
            )}
          </ListItemButton>
        );

        return (
          <ListItem key={to} disablePadding>
            {collapsed ? (
              <Tooltip title={label} placement="right">
                {link}
              </Tooltip>
            ) : (
              link
            )}
          </ListItem>
        );
      })}
    </List>
  );
}
