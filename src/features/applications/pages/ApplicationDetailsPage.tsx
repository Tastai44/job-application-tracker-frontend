import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { ChevronDown, Lock, Pencil, Trash2 } from 'lucide-react';
import { useSnackbar } from 'notistack';
import { useId, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';

import { BackLink } from '@/components/common/BackLink';
import { PageHeader } from '@/components/common/PageHeader';
import { DetailList, ExternalLink } from '@/components/data-display/DetailList';
import { ApplicationStatusChip } from '@/components/data-display/StatusChip';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { ApplicationInterviewsCard } from '@/features/interviews/components/ApplicationInterviewsCard';
import { paths, recordPaths } from '@/routes/paths';
import type { ApplicationStatus, JobApplicationDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { applicationStatusLabels, employmentTypeLabels, workModeLabels } from '@/utils/enumLabels';
import { formatDate, formatDateOfTimestamp, formatDateTime, formatSalary } from '@/utils/format';

import { useDeleteApplicationMutation, useGetApplicationQuery } from '../api/applicationsApi';
import { ChangeStatusDialog } from '../components/ChangeStatusDialog';
import { DescriptionCard } from '../components/DescriptionCard';
import { NoteLogCard } from '../components/NoteLogCard';
import { TERMINAL_STATUSES } from '../schemas';

export function ApplicationDetailsPage() {
  const { applicationId = '' } = useParams();
  const { data: application, error, isLoading, isFetching, refetch } = useGetApplicationQuery(applicationId);

  if (isLoading) {
    return (
      <>
        <BackLink to={paths.applications}>Applications</BackLink>
        <LoadingSkeleton variant="detail" label="Loading application…" />
      </>
    );
  }
  if (error || !application) {
    const notFound = toApiError(error).kind === 'notFound';
    return (
      <>
        <BackLink to={paths.applications}>Applications</BackLink>
        <ErrorState
          error={error}
          title={notFound ? 'Application not found' : undefined}
          onRetry={notFound ? undefined : () => void refetch()}
          retrying={isFetching}
        />
      </>
    );
  }
  return <ApplicationDetails application={application} />;
}

function ApplicationDetails({ application }: { application: JobApplicationDto }) {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const menuId = useId();
  const [statusAnchor, setStatusAnchor] = useState<HTMLElement | null>(null);
  const [target, setTarget] = useState<ApplicationStatus | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteApplication, { isLoading: deletingNow }] = useDeleteApplicationMutation();
  const nextStatuses = application.allowedNextStatuses;

  const confirmDelete = async () => {
    try {
      await deleteApplication({ id: application.id, companyId: application.company.id }).unwrap();
      enqueueSnackbar('Application deleted.', { variant: 'success' });
      void navigate(paths.applications, { replace: true });
    } catch (error) {
      setDeleting(false);
      enqueueSnackbar(toApiError(error).message, { variant: 'error' });
    }
  };

  const subtitle = (
    <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      <Link component={RouterLink} to={recordPaths.company(application.company.id)}>
        {application.company.name}
      </Link>
      {application.location && <span aria-hidden>·</span>}
      {application.location}
    </Box>
  );

  return (
    <>
      <BackLink to={paths.applications}>Applications</BackLink>
      <PageHeader
        title={application.jobTitle}
        description={subtitle}
        actions={
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {nextStatuses.length > 0 && (
              <>
                <Button
                  variant="contained"
                  endIcon={<ChevronDown size={16} aria-hidden />}
                  aria-haspopup="menu"
                  aria-controls={statusAnchor ? menuId : undefined}
                  aria-expanded={statusAnchor ? true : undefined}
                  onClick={(event) => {
                    setStatusAnchor(event.currentTarget);
                  }}
                >
                  Change status
                </Button>
                <Menu
                  id={menuId}
                  anchorEl={statusAnchor}
                  open={!!statusAnchor}
                  onClose={() => {
                    setStatusAnchor(null);
                  }}
                >
                  {nextStatuses.map((status) => (
                    <MenuItem
                      key={status}
                      onClick={() => {
                        setStatusAnchor(null);
                        setTarget(status);
                      }}
                    >
                      <ListItemText
                        primary={applicationStatusLabels[status]}
                        secondary={TERMINAL_STATUSES.includes(status) ? 'Closes the application' : undefined}
                      />
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
            {!application.isClosed && (
              <Button
                variant="outlined"
                component={RouterLink}
                to={recordPaths.editApplication(application.id)}
                startIcon={<Pencil size={16} aria-hidden />}
              >
                Edit
              </Button>
            )}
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

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <ApplicationStatusChip status={application.status} size="medium" />
        {application.isClosed && (
          <Chip
            icon={<Lock size={14} aria-hidden />}
            label={`Closed ${formatDateOfTimestamp(application.closedAtUtc)}`}
            variant="outlined"
          />
        )}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '3fr 2fr' }, alignItems: 'start' }}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Card component="section" aria-labelledby="details-heading">
            <CardContent>
              <Typography id="details-heading" variant="h6" component="h2" sx={{ mb: 2 }}>
                Details
              </Typography>
              <DetailList
                items={[
                  {
                    label: 'Company',
                    value: (
                      <Link component={RouterLink} to={recordPaths.company(application.company.id)}>
                        {application.company.name}
                      </Link>
                    ),
                  },
                  {
                    label: 'Job ad',
                    value: application.jobUrl ? <ExternalLink href={application.jobUrl} /> : null,
                  },
                  { label: 'Location', value: application.location },
                  {
                    label: 'Work mode',
                    value:
                      application.workMode === 'Unspecified' ? null : workModeLabels[application.workMode],
                  },
                  {
                    label: 'Employment type',
                    value:
                      application.employmentType === 'Unspecified'
                        ? null
                        : employmentTypeLabels[application.employmentType],
                  },
                  { label: 'Salary', value: application.salary ? formatSalary(application.salary) : null },
                  {
                    label: 'Applied on',
                    value: application.appliedOn ? formatDate(application.appliedOn) : null,
                    empty: 'Not applied yet',
                  },
                  { label: 'Added', value: formatDateOfTimestamp(application.createdAtUtc) },
                ]}
              />
            </CardContent>
          </Card>
          <DescriptionCard application={application} />
          <NoteLogCard applicationId={application.id} />
        </Box>

        <Box sx={{ display: 'grid', gap: 2 }}>
          <ApplicationInterviewsCard application={application} />
          <StatusHistoryCard application={application} />
        </Box>
      </Box>

      <ChangeStatusDialog
        application={application}
        target={target}
        onClose={() => {
          setTarget(null);
        }}
      />
      <ConfirmDialog
        open={deleting}
        title="Delete this application?"
        description={`"${application.jobTitle}" at ${application.company.name} will be deleted, with its interviews, status history and notes. This can't be undone.`}
        confirmLabel="Delete application"
        destructive
        loading={deletingNow}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          setDeleting(false);
        }}
      />
    </>
  );
}

function StatusHistoryCard({ application }: { application: JobApplicationDto }) {
  // Newest first reads best on a details page; the API returns oldest first.
  const history = [...application.statusHistory].reverse();
  return (
    <Card component="section" aria-labelledby="history-heading">
      <CardContent>
        <Typography id="history-heading" variant="h6" component="h2" sx={{ mb: 1.5 }}>
          Status history
        </Typography>
        <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {history.map((change, index) => (
            <Box
              component="li"
              key={change.id}
              sx={{
                position: 'relative',
                pl: 3,
                pb: index === history.length - 1 ? 0 : 2,
                // The timeline: a dot per change, joined by a line.
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  left: 5,
                  top: 6,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  bgcolor: index === 0 ? 'primary.main' : 'divider',
                },
                '&::after':
                  index === history.length - 1
                    ? undefined
                    : {
                        content: '""',
                        position: 'absolute',
                        left: '9.5px',
                        top: '20px',
                        bottom: 0,
                        // A string: in sx, width: 1 means 100%.
                        width: '1px',
                        bgcolor: 'divider',
                      },
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {change.fromStatus
                  ? `${applicationStatusLabels[change.fromStatus]} → ${applicationStatusLabels[change.toStatus]}`
                  : `Added as ${applicationStatusLabels[change.toStatus]}`}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {formatDateTime(change.changedAtUtc)}
              </Typography>
              {change.note && (
                <Typography
                  variant="body2"
                  sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                >
                  {change.note}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}
