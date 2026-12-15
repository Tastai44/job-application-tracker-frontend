import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useColorScheme } from '@mui/material/styles';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import { Check, type LucideIcon, Monitor, Moon, Sun } from 'lucide-react';
import { type MouseEvent, useId, useState } from 'react';

type Mode = 'light' | 'dark' | 'system';

const MODES: readonly { value: Mode; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** The stored preference ('system' until the user picks one) and the scheme actually shown. */
function useThemeMode() {
  const { mode, systemMode, setMode } = useColorScheme();
  const current: Mode = mode ?? 'system';
  const resolved = current === 'system' ? (systemMode ?? 'light') : current;
  return { current, resolved, setMode };
}

/** Top-bar button: shows the scheme in use, opens a Light / Dark / System menu. */
export function ThemeModeMenu() {
  const { current, resolved, setMode } = useThemeMode();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const currentLabel = MODES.find((m) => m.value === current)?.label ?? 'System';
  const ButtonIcon = resolved === 'dark' ? Moon : Sun;

  const choose = (mode: Mode) => {
    setMode(mode);
    setAnchor(null);
  };

  return (
    <>
      <Tooltip title="Theme">
        <IconButton
          aria-label={`Theme: ${currentLabel}`}
          aria-haspopup="menu"
          aria-controls={anchor ? menuId : undefined}
          aria-expanded={anchor ? 'true' : undefined}
          onClick={(event: MouseEvent<HTMLElement>) => {
            setAnchor(event.currentTarget);
          }}
        >
          <ButtonIcon size={18} aria-hidden />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => {
          setAnchor(null);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {MODES.map(({ value, label, icon: Icon }) => (
          <MenuItem
            key={value}
            role="menuitemradio"
            aria-checked={current === value}
            selected={current === value}
            onClick={() => {
              choose(value);
            }}
          >
            <ListItemIcon>
              <Icon size={16} aria-hidden />
            </ListItemIcon>
            <ListItemText>{label}</ListItemText>
            {current === value && <Check size={16} aria-hidden style={{ marginLeft: 16 }} />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** Settings-page control: a segmented Light / Dark / System toggle. */
export function ThemeModeSelector() {
  const { current, setMode } = useThemeMode();

  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={current}
      aria-label="Theme"
      onChange={(_event, value: Mode | null) => {
        // Clicking the active option sends null; keep the current choice.
        if (value) setMode(value);
      }}
    >
      {MODES.map(({ value, label, icon: Icon }) => (
        <ToggleButton key={value} value={value} sx={{ gap: 1, px: 2, textTransform: 'none' }}>
          <Icon size={16} aria-hidden />
          {label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
