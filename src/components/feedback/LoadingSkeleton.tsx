import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

import { visuallyHidden } from '@/utils/a11y';

interface LoadingSkeletonProps {
  /** Shape of the content being loaded, so the layout doesn't jump when it arrives. */
  variant?: 'table' | 'cards' | 'detail';
  /** Rows for 'table', cards for 'cards'. */
  count?: number;
  /** Announced to screen readers. */
  label?: string;
}

export function LoadingSkeleton({ variant = 'table', count = 5, label = 'Loading…' }: LoadingSkeletonProps) {
  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={visuallyHidden}>
        {label}
      </Box>
      <Box aria-hidden>
        {variant === 'table' && <TableSkeleton rows={count} />}
        {variant === 'cards' && <CardsSkeleton cards={count} />}
        {variant === 'detail' && <DetailSkeleton />}
      </Box>
    </Box>
  );
}

function TableSkeleton({ rows }: { rows: number }) {
  return (
    <Card>
      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Skeleton variant="text" width="30%" />
      </Box>
      {Array.from({ length: rows }, (_, index) => (
        <Stack
          key={index}
          direction="row"
          spacing={2}
          sx={{
            px: 2,
            py: 1.5,
            alignItems: 'center',
            borderBottom: index < rows - 1 ? 1 : 0,
            borderColor: 'divider',
          }}
        >
          <Skeleton variant="text" sx={{ flex: 3 }} />
          <Skeleton variant="text" sx={{ flex: 2 }} />
          <Skeleton variant="rounded" width={72} height={22} />
          <Skeleton variant="text" sx={{ flex: 1 }} />
        </Stack>
      ))}
    </Card>
  );
}

function CardsSkeleton({ cards }: { cards: number }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
      }}
    >
      {Array.from({ length: cards }, (_, index) => (
        <Card key={index} sx={{ p: 2 }}>
          <Skeleton variant="text" width="50%" />
          <Skeleton variant="text" width="30%" sx={{ fontSize: '1.75rem' }} />
          <Skeleton variant="text" width="70%" />
        </Card>
      ))}
    </Box>
  );
}

function DetailSkeleton() {
  return (
    <Stack spacing={2}>
      <Skeleton variant="text" width="40%" sx={{ fontSize: '1.75rem' }} />
      <Skeleton variant="text" width="25%" />
      <Card sx={{ p: 2 }}>
        <Stack spacing={1}>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} variant="text" width={`${String(90 - index * 15)}%`} />
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}
