import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { BriefcaseBusiness, Pencil, Plus, Trash2 } from 'lucide-react';
import { useSnackbar } from 'notistack';
import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';

import { BackLink } from '@/components/common/BackLink';
import { PageHeader } from '@/components/common/PageHeader';
import { DetailList, ExternalLink } from '@/components/data-display/DetailList';
import { ApplicationStatusChip } from '@/components/data-display/StatusChip';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { useListApplicationsQuery } from '@/features/applications/api/applicationsApi';
import { paths, recordPaths } from '@/routes/paths';
import type { CompanyDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { formatDate, formatDateOfTimestamp } from '@/utils/format';

import { useDeleteCompanyMutation, useGetCompanyQuery } from '../api/companiesApi';
import { CompanyFormDialog } from '../components/CompanyFormDialog';

/** Applications shown here before linking to the full, filterable list. */
const PREVIEW_SIZE = 10;

export function CompanyDetailsPage() {
  const { companyId = '' } = useParams();
  const { data: company, error, isLoading, isFetching, refetch } = useGetCompanyQuery(companyId);

  if (isLoading) {
    return (
      <>
        <BackLink to={paths.companies}>Companies</BackLink>
        <LoadingSkeleton variant="detail" label="Loading company…" />
      </>
    );
  }
  if (error || !company) {
    const notFound = toApiError(error).kind === 'notFound';
    return (
      <>
        <BackLink to={paths.companies}>Companies</BackLink>
        <ErrorState
          error={error}
          title={notFound ? 'Company not found' : undefined}
          onRetry={notFound ? undefined : () => void refetch()}
          retrying={isFetching}
        />
      </>
    );
  }
  return <CompanyDetails company={company} />;
}

function CompanyDetails({ company }: { company: CompanyDto }) {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteCompany, { isLoading: deletingNow }] = useDeleteCompanyMutation();
  const hasApplications = company.applicationCount > 0;

  const confirmDelete = async () => {
    try {
      await deleteCompany(company.id).unwrap();
      enqueueSnackbar(`${company.name} deleted.`, { variant: 'success' });
      void navigate(paths.companies, { replace: true });
    } catch (error) {
      setDeleting(false);
      // 409 if applications were added meanwhile; the message says so.
      enqueueSnackbar(toApiError(error).message, { variant: 'error' });
    }
  };

  return (
    <>
      <BackLink to={paths.companies}>Companies</BackLink>
      <PageHeader
        title={company.name}
        description={[company.industry, company.location].filter(Boolean).join(' · ') || undefined}
        actions={
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={<Pencil size={16} aria-hidden />}
              onClick={() => {
                setEditing(true);
              }}
            >
              Edit
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<Trash2 size={16} aria-hidden />}
              onClick={() => {
                setDeleting(true);
              }}
            >
              Delete
            </Button>
          </Box>
        }
      />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '2fr 3fr' }, alignItems: 'start' }}>
        <Card component="section" aria-labelledby="company-details-heading">
          <CardContent>
            <Typography id="company-details-heading" variant="h6" component="h2" sx={{ mb: 2 }}>
              Details
            </Typography>
            <DetailList
              items={[
                {
                  label: 'Website',
                  value: company.website ? <ExternalLink href={company.website} /> : null,
                },
                { label: 'Industry', value: company.industry },
                { label: 'Location', value: company.location },
                { label: 'Added', value: formatDateOfTimestamp(company.createdAtUtc) },
                {
                  label: 'Notes',
                  value: company.notes ? (
                    <Box component="span" sx={{ whiteSpace: 'pre-wrap' }}>
                      {company.notes}
                    </Box>
                  ) : null,
                  empty: 'No notes',
                },
              ]}
            />
          </CardContent>
        </Card>
        <CompanyApplications company={company} />
      </Box>

      <CompanyFormDialog
        open={editing}
        company={company}
        onClose={() => {
          setEditing(false);
        }}
      />
      {hasApplications ? (
        <Dialog
          open={deleting}
          onClose={() => {
            setDeleting(false);
          }}
          aria-labelledby="cannot-delete-title"
        >
          <DialogTitle id="cannot-delete-title">{company.name} can&apos;t be deleted yet</DialogTitle>
          <DialogContent>
            <DialogContentText>
              It still has{' '}
              {company.applicationCount === 1 ? 'an application' : `${company.applicationCount} applications`}
              . Delete them, or move them to another company, first.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              autoFocus
              onClick={() => {
                setDeleting(false);
              }}
            >
              OK
            </Button>
          </DialogActions>
        </Dialog>
      ) : (
        <ConfirmDialog
          open={deleting}
          title={`Delete ${company.name}?`}
          description="This removes the company and its details. This can't be undone."
          confirmLabel="Delete company"
          destructive
          loading={deletingNow}
          onConfirm={() => void confirmDelete()}
          onClose={() => {
            setDeleting(false);
          }}
        />
      )}
    </>
  );
}

function CompanyApplications({ company }: { company: CompanyDto }) {
  const { data, error, isLoading, isFetching, refetch } = useListApplicationsQuery({
    companyId: company.id,
    pageSize: PREVIEW_SIZE,
    sort: 'Recent',
  });

  let content;
  if (isLoading) content = <LoadingSkeleton variant="table" count={3} label="Loading applications…" />;
  else if (error || !data)
    content = <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />;
  else if (data.totalCount === 0)
    content = (
      <EmptyState
        icon={BriefcaseBusiness}
        headingLevel="h3"
        title="No applications yet"
        description={`Track a role at ${company.name}.`}
        action={
          <Button component={RouterLink} to={recordPaths.newApplication(company.id)} variant="contained">
            Add application
          </Button>
        }
      />
    );
  else
    content = (
      <>
        <List disablePadding>
          {data.items.map((application) => (
            <ListItemButton
              key={application.id}
              component={RouterLink}
              to={recordPaths.application(application.id)}
              sx={{ borderRadius: 1, gap: 2 }}
            >
              <ListItemText
                primary={application.jobTitle}
                secondary={
                  application.appliedOn ? `Applied ${formatDate(application.appliedOn)}` : 'Not applied yet'
                }
              />
              <ApplicationStatusChip status={application.status} />
            </ListItemButton>
          ))}
        </List>
        {data.totalCount > data.items.length && (
          <Link
            component={RouterLink}
            to={`${paths.applications}?companyId=${encodeURIComponent(company.id)}`}
            sx={{ display: 'inline-block', mt: 1.5, ml: 2 }}
          >
            View all {data.totalCount} applications
          </Link>
        )}
      </>
    );

  return (
    <Card component="section" aria-labelledby="company-applications-heading">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <Typography id="company-applications-heading" variant="h6" component="h2">
            Applications
          </Typography>
          {data && data.totalCount > 0 && (
            <Button
              size="small"
              component={RouterLink}
              to={recordPaths.newApplication(company.id)}
              startIcon={<Plus size={16} aria-hidden />}
            >
              Add application
            </Button>
          )}
        </Box>
        {content}
      </CardContent>
    </Card>
  );
}
