import Link from '@mui/material/Link';
import { ArrowLeft } from 'lucide-react';
import { Link as RouterLink } from 'react-router';

/** "← Companies" above a details page's header. */
export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      component={RouterLink}
      to={to}
      underline="hover"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        mb: 1,
        fontSize: '0.875rem',
        color: 'text.secondary',
      }}
    >
      <ArrowLeft size={14} aria-hidden />
      {children}
    </Link>
  );
}
