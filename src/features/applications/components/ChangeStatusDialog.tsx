import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useSnackbar } from 'notistack';
import { useId, useState } from 'react';

import type { ApplicationStatus, JobApplicationDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { applicationStatusLabels } from '@/utils/enumLabels';
import { toIsoDate } from '@/utils/format';

import { useChangeApplicationStatusMutation } from '../api/applicationsApi';
import { APPLICATION_LIMITS, latestAppliedOn, TERMINAL_STATUSES } from '../schemas';

interface ChangeStatusDialogProps {
  application: JobApplicationDto;
  /** The status chosen from the menu; null when closed. */
  target: ApplicationStatus | null;
  onClose: () => void;
}

export function ChangeStatusDialog({ application, target, onClose }: ChangeStatusDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={target !== null} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby={titleId}>
      {target && (
        <ChangeStatusForm application={application} target={target} onClose={onClose} titleId={titleId} />
      )}
    </Dialog>
  );
}

function ChangeStatusForm({
  application,
  target,
  onClose,
  titleId,
}: ChangeStatusDialogProps & { target: ApplicationStatus; titleId: string }) {
  const { enqueueSnackbar } = useSnackbar();
  const [changeStatus, { isLoading }] = useChangeApplicationStatusMutation();
  const [note, setNote] = useState('');
  const [appliedOn, setAppliedOn] = useState<Date | null>(new Date());
  const [error, setError] = useState<string | null>(null);
  const closes = TERMINAL_STATUSES.includes(target);
  const pendingInterviews = application.interviews.filter((i) => i.outcome === 'Pending').length;
  const asksForDate = target === 'Applied';
  const dateInvalid =
    asksForDate && appliedOn !== null && (Number.isNaN(appliedOn.getTime()) || appliedOn > latestAppliedOn());

  const submit = async () => {
    setError(null);
    try {
      await changeStatus({
        id: application.id,
        body: {
          status: target,
          note: note.trim() === '' ? null : note.trim(),
          appliedOn: asksForDate && appliedOn ? toIsoDate(appliedOn) : null,
        },
      }).unwrap();
      enqueueSnackbar(`Status changed to ${applicationStatusLabels[target]}.`, { variant: 'success' });
      onClose();
    } catch (err) {
      // 409: the status changed meanwhile (e.g. in another tab). The application refetches, so the menu updates.
      setError(toApiError(err).message);
    }
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!dateInvalid) void submit();
      }}
    >
      <DialogTitle id={titleId}>Move to {applicationStatusLabels[target]}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        {error && <Alert severity="error">{error}</Alert>}
        {closes && (
          <Alert severity="warning">
            This closes the application: its details can no longer be edited
            {pendingInterviews > 0
              ? `, and ${pendingInterviews === 1 ? 'its pending interview is' : `its ${pendingInterviews} pending interviews are`} cancelled`
              : ''}
            . This can&apos;t be undone.
          </Alert>
        )}
        {asksForDate && (
          <DatePicker
            label="Applied on"
            value={appliedOn}
            onChange={setAppliedOn}
            maxDate={latestAppliedOn()}
            slotProps={{
              textField: {
                error: dateInvalid,
                helperText: dateInvalid ? "The applied date can't be in the future." : 'Defaults to today.',
              },
            }}
          />
        )}
        <TextField
          label="Note (optional)"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
          multiline
          minRows={2}
          maxRows={8}
          autoFocus={!asksForDate}
          helperText="Saved in the status history."
          slotProps={{ htmlInput: { maxLength: APPLICATION_LIMITS.notes } }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          color={closes ? 'warning' : 'primary'}
          loading={isLoading}
          disabled={dateInvalid}
        >
          Move to {applicationStatusLabels[target]}
        </Button>
      </DialogActions>
    </Box>
  );
}
