import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

import { visuallyHidden } from '@/utils/a11y';

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Shown when the value is empty. Default "–". */
  empty?: string;
}

/** Label/value pairs as a description list: two columns on wider screens, stacked on phones. */
export function DetailList({ items }: { items: DetailItem[] }) {
  return (
    <Box
      component="dl"
      sx={{
        display: 'grid',
        gridTemplateColumns: { sm: '160px 1fr' },
        columnGap: 2,
        rowGap: { xs: 0.5, sm: 1.5 },
        m: 0,
      }}
    >
      {items.map(({ label, value, empty = '–' }) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Typography component="dt" variant="body2" sx={{ color: 'text.secondary', mt: { xs: 1, sm: 0 } }}>
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere' }}>
            {value === null || value === undefined || value === '' ? (
              <Box component="span" sx={{ color: 'text.disabled' }}>
                {empty}
              </Box>
            ) : (
              value
            )}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** An external link that opens in a new tab, safely (no opener access). */
export function ExternalLink({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <Box component="a" href={href} target="_blank" rel="noopener noreferrer" sx={{ color: 'primary.main' }}>
      {children ?? href}
      <Box component="span" sx={visuallyHidden}>
        {' '}
        (opens in a new tab)
      </Box>
    </Box>
  );
}
