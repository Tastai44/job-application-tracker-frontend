import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Inbox, type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** e.g. a "Create" button, or "Clear filters" when a search found nothing. */
  action?: ReactNode;
  /** Use 'h2' inside a page (default), 'h3' inside a section that already has an h2. */
  headingLevel?: 'h2' | 'h3';
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  headingLevel = 'h2',
}: EmptyStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 1,
        py: 6,
        px: 3,
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 44,
          height: 44,
          mb: 1,
          borderRadius: '50%',
          color: 'text.secondary',
          bgcolor: 'action.hover',
        }}
      >
        <Icon size={22} strokeWidth={1.75} />
      </Box>
      <Typography variant="h5" component={headingLevel}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 420 }}>
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 1.5 }}>{action}</Box>}
    </Box>
  );
}
