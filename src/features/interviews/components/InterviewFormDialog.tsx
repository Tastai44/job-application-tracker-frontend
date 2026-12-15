import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { useSnackbar } from 'notistack';
import { useId, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import type { InterviewDto, JobApplicationDto } from '@/services/api/apiTypes';
import { interviewTypeLabels } from '@/utils/enumLabels';
import { applyServerErrors, formErrorMessage } from '@/utils/serverFormErrors';

import { useScheduleInterviewMutation, useUpdateInterviewMutation } from '../api/interviewsApi';
import {
  INTERVIEW_ERROR_ALIASES,
  INTERVIEW_LIMITS,
  INTERVIEW_TYPES,
  type InterviewFormValues,
  interviewFormValues,
  interviewSchema,
  toInterviewRequest,
} from '../schemas';

interface InterviewFormDialogProps {
  open: boolean;
  application: Pick<JobApplicationDto, 'id' | 'status' | 'appliedOn'>;
  /** Edit this interview; omit to schedule a new one. */
  interview?: InterviewDto | null;
  onClose: () => void;
}

const FIELDS = ['type', 'scheduledAt', 'location', 'notes'] as const;

/** Schedule or edit an interview. The date and time are local in the form and sent to the API as UTC. */
export function InterviewFormDialog(props: InterviewFormDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const titleId = useId();
  const [saving, setSaving] = useState(false);

  // The form mounts with the dialog, so every opening starts from the interview (or a blank form).
  return (
    <Dialog
      open={props.open}
      onClose={saving ? undefined : props.onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
    >
      <InterviewForm {...props} titleId={titleId} onSavingChange={setSaving} />
    </Dialog>
  );
}

function InterviewForm({
  application,
  interview,
  onClose,
  titleId,
  onSavingChange,
}: InterviewFormDialogProps & { titleId: string; onSavingChange: (saving: boolean) => void }) {
  const { enqueueSnackbar } = useSnackbar();
  const [schedule, scheduleState] = useScheduleInterviewMutation();
  const [update, updateState] = useUpdateInterviewMutation();
  const saving = scheduleState.isLoading || updateState.isLoading;
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = !!interview;
  const schema = useMemo(() => interviewSchema(application.appliedOn), [application.appliedOn]);

  const { control, handleSubmit, setError } = useForm<InterviewFormValues>({
    resolver: zodResolver(schema),
    defaultValues: interviewFormValues(interview),
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    onSavingChange(true);
    const body = toInterviewRequest(values);
    try {
      if (interview) {
        await update({ applicationId: application.id, interviewId: interview.id, body }).unwrap();
        enqueueSnackbar('Interview updated.', { variant: 'success' });
      } else {
        await schedule({ applicationId: application.id, body }).unwrap();
        enqueueSnackbar(
          application.status === 'Applied'
            ? 'Interview scheduled. The application moved to Interviewing.'
            : 'Interview scheduled.',
          { variant: 'success' },
        );
      }
      onSavingChange(false);
      onClose();
    } catch (error) {
      onSavingChange(false);
      const left = applyServerErrors(error, setError, FIELDS, INTERVIEW_ERROR_ALIASES);
      if (!left) return;
      if (left.kind === 'conflict' && /already scheduled/i.test(left.message)) {
        // The API names the clashing minute in UTC; say it in the user's terms instead.
        setError(
          'scheduledAt',
          { type: 'server', message: 'Another interview for this application is already at this time.' },
          { shouldFocus: true },
        );
      } else if (left.kind === 'unprocessable') {
        // The only rule here: an interview can't be before the applied date.
        setError('scheduledAt', { type: 'server', message: left.message }, { shouldFocus: true });
      } else {
        // e.g. 409: the application was closed or changed status elsewhere.
        setFormError(formErrorMessage(left));
      }
    }
  });

  return (
    <Box component="form" noValidate onSubmit={(event) => void onSubmit(event)}>
      <DialogTitle id={titleId}>{isEdit ? 'Edit interview' : 'Schedule interview'}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        {formError && <Alert severity="error">{formError}</Alert>}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' } }}>
          <Controller
            name="type"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                select
                label="Type"
                required
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
              >
                {INTERVIEW_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {interviewTypeLabels[type]}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="scheduledAt"
            control={control}
            render={({ field: { ref, onBlur, ...field }, fieldState }) => (
              <DateTimePicker
                {...field}
                inputRef={ref}
                label="Date and time"
                ampm
                slotProps={{
                  textField: {
                    required: true,
                    onBlur,
                    error: !!fieldState.error,
                    helperText: fieldState.error?.message ?? 'Your local time.',
                  },
                }}
              />
            )}
          />
        </Box>
        <Controller
          name="location"
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <TextField
              {...field}
              inputRef={ref}
              label="Location or meeting link"
              placeholder="e.g. Level 3, 1 George St, or https://zoom.us/j/…"
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? 'A full https:// link becomes clickable.'}
              slotProps={{ htmlInput: { maxLength: INTERVIEW_LIMITS.location } }}
            />
          )}
        />
        <Controller
          name="notes"
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <TextField
              {...field}
              inputRef={ref}
              label="Notes"
              placeholder="Who you're meeting, what to prepare…"
              multiline
              minRows={3}
              maxRows={10}
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
              slotProps={{ htmlInput: { maxLength: INTERVIEW_LIMITS.notes } }}
            />
          )}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={saving}>
          {isEdit ? 'Save changes' : 'Schedule interview'}
        </Button>
      </DialogActions>
    </Box>
  );
}
