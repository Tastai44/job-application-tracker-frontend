import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { LogOut } from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { useGetCurrentUserQuery } from '@/features/auth/api/authApi';
import { useSignOut } from '@/features/auth/hooks/useSignOut';

/**
 * Read-only: the API has no endpoints to change the email or password, so there are no edit controls here
 * (rather than buttons that would do nothing).
 */
export function ProfilePage() {
  const { data: user, error, isLoading, isFetching, refetch } = useGetCurrentUserQuery(undefined);
  const { signOut, signingOut } = useSignOut();

  return (
    <>
      <PageHeader title="Profile" description="Your account and session." />
      <Box sx={{ display: 'grid', gap: 2, maxWidth: 720 }}>
        <Card component="section" aria-labelledby="account-heading">
          <CardContent>
            <Typography id="account-heading" variant="h6" component="h2" sx={{ mb: 2 }}>
              Account
            </Typography>
            {isLoading ? (
              <LoadingSkeleton variant="detail" label="Loading your account…" />
            ) : error || !user ? (
              <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />
            ) : (
              <Box
                component="dl"
                sx={{ display: 'grid', gridTemplateColumns: { sm: '140px 1fr' }, gap: 1.5, m: 0 }}
              >
                <Typography component="dt" variant="body2" sx={{ color: 'text.secondary' }}>
                  Email
                </Typography>
                <Typography
                  component="dd"
                  variant="body2"
                  sx={{ m: 0, fontWeight: 500, wordBreak: 'break-all' }}
                >
                  {user.email}
                </Typography>
                <Typography component="dt" variant="body2" sx={{ color: 'text.secondary' }}>
                  User ID
                </Typography>
                <Typography
                  component="dd"
                  variant="body2"
                  sx={{ m: 0, fontFamily: 'ui-monospace, monospace', wordBreak: 'break-all' }}
                >
                  {user.id}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="session-heading">
          <CardContent>
            <Typography id="session-heading" variant="h6" component="h2" sx={{ mb: 1 }}>
              Session
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2, maxWidth: 560 }}>
              You stay signed in on this browser while you keep using the app. Signing out ends this
              browser&apos;s session on the server too.
            </Typography>
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogOut size={16} aria-hidden />}
              loading={signingOut}
              onClick={() => void signOut()}
            >
              Sign out
            </Button>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
