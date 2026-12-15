import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Layout for a row of list filters: one full-width field per line on phones, wrapping inline fields from `sm` up.
 * Buttons keep their natural width.
 */
export const filterRowSx = {
  display: { xs: 'grid', sm: 'flex' },
  gridTemplateColumns: '1fr',
  flexWrap: 'wrap',
  alignItems: { sm: 'center' },
  gap: 1.5,
  '& > .MuiButton-root': { justifySelf: 'start' },
} satisfies SxProps<Theme>;
