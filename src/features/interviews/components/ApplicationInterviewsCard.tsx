import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { CalendarPlus, CheckCircle2, CircleSlash, EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useSnackbar } from 'notistack';
import { useState } from 'react';

import { InterviewOutcomeChip, ToneChip } from '@/components/data-display/StatusChip';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import type { InterviewDto, JobApplicationDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { applicationStatusLabels, interviewTypeLabels } from '@/utils/enumLabels';
import { formatDateTime } from '@/utils/format';

import { useDeleteInterviewMutation } from '../api/interviewsApi';
import { canScheduleFor, type RecordableOutcome } from '../schemas';
import { InterviewFormDialog } from './InterviewFormDialog';
import { InterviewLocation } from './InterviewLocation';
import { RecordOutcomeDialog } from './RecordOutcomeDialog';

interface Props {
  application: JobApplicationDto;
  /** For tests: the current time, to flag overdue interviews. */
  now?: Date;
}

/**
 * The interviews of one application, earliest first, with every action the API allows: schedule (Applied or
 * Interviewing only), and for pending interviews on an open application edit, record an outcome, cancel and delete.
 */
export function ApplicationInterviewsCard({ application, now = new Date() }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InterviewDto | null>(null);
  const [recording, setRecording] = useState<{ interview: InterviewDto; outcome?: RecordableOutcome } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<InterviewDto | null>(null);
  const [deleteInterview, { isLoading: deletingNow }] = useDeleteInterviewMutation();

  const interviews = [...application.interviews].sort((a, b) =>
    a.scheduledAtUtc.localeCompare(b.scheduledAtUtc),
  );
  const canSchedule = canScheduleFor(application.status);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteInterview({ applicationId: application.id, interviewId: deleting.id }).unwrap();
      enqueueSnackbar('Interview deleted.', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar(toApiError(error).message, { variant: 'error' });
    }
    setDeleting(null);
  };

  return (
    <Card component="section" aria-labelledby="interviews-heading">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <Typography id="interviews-heading" variant="h6" component="h2">
            Interviews
          </Typography>
          {canSchedule && (
            <Button
              size="small"
              startIcon={<CalendarPlus size={14} aria-hidden />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Schedule
            </Button>
          )}
        </Box>

        {interviews.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            No interviews yet.
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 2 }}>
            {interviews.map((interview) => (
              <InterviewItem
                key={interview.id}
                interview={interview}
                actionable={!application.isClosed && interview.outcome === 'Pending'}
                overdue={interview.outcome === 'Pending' && new Date(interview.scheduledAtUtc) < now}
                onEdit={() => {
                  setEditing(interview);
                  setFormOpen(true);
                }}
                onRecord={(outcome) => {
                  setRecording({ interview, outcome });
                }}
                onDelete={() => {
                  setDeleting(interview);
                }}
              />
            ))}
          </Box>
        )}

        {!canSchedule && !application.isClosed && (
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 1.5 }}>
            {application.status === 'Wishlist'
              ? 'Move the application to Applied to schedule interviews.'
              : `Interviews can't be scheduled while the application is at ${applicationStatusLabels[application.status]}.`}
          </Typography>
        )}
      </CardContent>

      <InterviewFormDialog
        open={formOpen}
        application={application}
        interview={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
      />
      <RecordOutcomeDialog
        applicationId={application.id}
        interview={recording?.interview ?? null}
        initialOutcome={recording?.outcome}
        onClose={() => {
          setRecording(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this interview?"
        description="Use this for an interview added by mistake. To record that it didn't happen, cancel it instead, which keeps it in the history."
        confirmLabel="Delete interview"
        destructive
        loading={deletingNow}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </Card>
  );
}

interface InterviewItemProps {
  interview: InterviewDto;
  actionable: boolean;
  overdue: boolean;
  onEdit: () => void;
  onRecord: (outcome?: RecordableOutcome) => void;
  onDelete: () => void;
}

function InterviewItem({ interview, actionable, overdue, onEdit, onRecord, onDelete }: InterviewItemProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const name = `${interviewTypeLabels[interview.type]} interview, ${formatDateTime(interview.scheduledAtUtc)}`;
  const close = () => {
    setAnchor(null);
  };

  return (
    <Box component="li" sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {interviewTypeLabels[interview.type]}
          </Typography>
          <InterviewOutcomeChip outcome={interview.outcome} />
          {overdue && <ToneChip label="Outcome needed" tone="amber" />}
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {formatDateTime(interview.scheduledAtUtc)}
        </Typography>
        {interview.location && (
          <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
            <InterviewLocation location={interview.location} />
          </Typography>
        )}
        {interview.notes && (
          <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {interview.notes}
          </Typography>
        )}
        {actionable && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<CheckCircle2 size={14} aria-hidden />}
            sx={{ mt: 1 }}
            onClick={() => {
              onRecord();
            }}
            aria-label={`Record outcome: ${name}`}
          >
            Record outcome
          </Button>
        )}
      </Box>
      {actionable && (
        <>
          <IconButton
            size="small"
            aria-label={`More actions: ${name}`}
            aria-haspopup="menu"
            aria-expanded={anchor ? true : undefined}
            onClick={(event) => {
              setAnchor(event.currentTarget);
            }}
          >
            <EllipsisVertical size={18} aria-hidden />
          </IconButton>
          <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
            <MenuItem
              onClick={() => {
                close();
                onEdit();
              }}
            >
              <ListItemIcon>
                <Pencil size={16} aria-hidden />
              </ListItemIcon>
              <ListItemText>Edit</ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                close();
                onRecord('Cancelled');
              }}
            >
              <ListItemIcon>
                <CircleSlash size={16} aria-hidden />
              </ListItemIcon>
              <ListItemText>Cancel interview</ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                close();
                onDelete();
              }}
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <Trash2 size={16} aria-hidden />
              </ListItemIcon>
              <ListItemText>Delete</ListItemText>
            </MenuItem>
          </Menu>
        </>
      )}
    </Box>
  );
}
