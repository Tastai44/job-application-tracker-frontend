import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import type { LucideIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import { formatNumber } from '@/utils/format';

interface StatCardProps {
  label: string;
  value: number | string | null | undefined;
  icon?: LucideIcon;
  /** Secondary line under the value, e.g. "3 in the last 7 days". */
  helper?: ReactNode;
  loading?: boolean;
}

/** A compact metric: label, large value, optional context line. Numbers are locale-formatted. */
export function StatCard({ label, value, icon: Icon, helper, loading = false }: StatCardProps) {
  const labelId = useId();
  const display = typeof value === 'number' ? formatNumber(value) : (value ?? '–');

  return (
    <Card component="section" aria-labelledby={labelId} aria-busy={loading} sx={{ p: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
        <Typography
          id={labelId}
          variant="body2"
          component="h2"
          sx={{ color: 'text.secondary', fontWeight: 500 }}
        >
          {label}
        </Typography>
        {Icon && (
          <Box
            aria-hidden
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 28,
              height: 28,
              borderRadius: 1,
              color: 'primary.main',
              bgcolor: 'action.hover',
            }}
          >
            <Icon size={16} strokeWidth={2} />
          </Box>
        )}
      </Box>

      {loading ? (
        <Skeleton variant="text" width="40%" sx={{ fontSize: '1.75rem' }} />
      ) : (
        <Typography
          component="p"
          sx={{ fontSize: '1.75rem', fontWeight: 650, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}
        >
          {display}
        </Typography>
      )}

      {helper && !loading && (
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 0.5 }}>
          {helper}
        </Typography>
      )}
    </Card>
  );
}
