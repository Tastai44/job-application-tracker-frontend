import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { paths } from '@/routes/paths';

/**
 * Searches applications by job title or company: submitting opens the applications list filtered by the text.
 * On phones it starts as an icon button and expands over the top bar.
 */
export function GlobalSearch() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [value, setValue] = useState('');
  const [expanded, setExpanded] = useState(false);

  if (!isDesktop && !expanded) {
    return (
      <IconButton
        aria-label="Search applications"
        onClick={() => {
          setExpanded(true);
        }}
      >
        <Search size={20} aria-hidden />
      </IconButton>
    );
  }

  const close = () => {
    setValue('');
    setExpanded(false);
  };

  return (
    <Box
      component="form"
      role="search"
      aria-label="Search applications"
      onSubmit={(event) => {
        event.preventDefault();
        const search = value.trim();
        void navigate(
          search ? `${paths.applications}?search=${encodeURIComponent(search)}` : paths.applications,
        );
        close();
      }}
      sx={
        isDesktop
          ? { width: 280 }
          : {
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              px: 1.5,
              bgcolor: 'background.paper',
              zIndex: 1,
            }
      }
    >
      <TextField
        size="small"
        type="search"
        placeholder="Search applications…"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
        autoFocus={!isDesktop}
        fullWidth
        slotProps={{
          htmlInput: {
            'aria-label': 'Search applications by job title or company',
            maxLength: 200,
            enterKeyHint: 'search',
          },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search size={16} aria-hidden />
              </InputAdornment>
            ),
            endAdornment: !isDesktop && (
              <InputAdornment position="end">
                <IconButton size="small" edge="end" aria-label="Close search" onClick={close}>
                  <X size={16} aria-hidden />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
    </Box>
  );
}
