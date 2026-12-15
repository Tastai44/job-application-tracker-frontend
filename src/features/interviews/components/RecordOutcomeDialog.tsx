import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import { useSnackbar } from 'notistack';
import { useId, useState } from 'react';

import type { InterviewDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { interviewOutcomeLabels, interviewTypeLabels } from '@/utils/enumLabels';
import { formatDateTime } from '@/utils/format';

import { useRecordInterviewOutcomeMutation } from '../api/interviewsApi';
import { INTERVIEW_LIMITS, RECORDABLE_OUTCOMES, type RecordableOutcome } from '../schemas';

interface RecordOutcomeDialogProps {
  applicationId: string;
  /** The interview to record; null when closed. */
  interview: InterviewDto | null;
  /** Preselects an outcome, e.g. Cancelled from a "Cancel interview" action. */
  initialOutcome?: RecordableOutcome;
  onClose: () => void;
}

const OUTCOME_HINTS: Record<RecordableOutcome, string> = {
  Passed: 'You moved forward.',
  Failed: "It didn't work out.",
  Cancelled: "The interview didn't happen.",
};

/** Records how an interview went. An outcome can be set once; after that the interview is read-only. */
export function RecordOutcomeDialog({ interview, ...props }: RecordOutcomeDialogProps) {
  const titleId = useId();
  return (
    <Dialog
      open={interview !== null}
      onClose={props.onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
    >
      {interview && <OutcomeForm {...props} interview={interview} titleId={titleId} />}
    </Dialog>
  );
}

function OutcomeForm({
  applicationId,
  interview,
  initialOutcome,
  onClose,
  titleId,
}: Omit<RecordOutcomeDialogProps, 'interview'> & { interview: InterviewDto; titleId: string }) {
  const { enqueueSnackbar } = useSnackbar();
  const [record, { isLoading }] = useRecordInterviewOutcomeMutation();
  const [outcome, setOutcome] = useState<RecordableOutcome | null>(initialOutcome ?? null);
  const [notes, setNotes] = useState(interview.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const labelId = useId();

  const submit = async () => {
    setTouched(true);
    if (!outcome) return;
    setError(null);
    try {
      // Null keeps the interview's notes as they are; a changed value (even empty) replaces them.
      const changed = notes.trim() !== (interview.notes ?? '').trim();
      await record({
        applicationId,
        interviewId: interview.id,
        body: { outcome, notes: changed ? notes.trim() : null },
      }).unwrap();
      enqueueSnackbar(`Interview marked ${interviewOutcomeLabels[outcome].toLowerCase()}.`, {
        variant: 'success',
      });
      onClose();
    } catch (err) {
      // 409: an outcome was already recorded (e.g. in another tab). The application refetches.
      setError(toApiError(err).message);
    }
  };

  const missing = touched && !outcome;

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <DialogTitle id={titleId}>Record outcome</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        <Box sx={{ typography: 'body2', color: 'text.secondary' }}>
          {interviewTypeLabels[interview.type]} · {formatDateTime(interview.scheduledAtUtc)}
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <FormControl error={missing} required>
          <FormLabel id={labelId}>Outcome</FormLabel>
          <RadioGroup
            aria-labelledby={labelId}
            value={outcome ?? ''}
            onChange={(event) => {
              setOutcome(event.target.value as RecordableOutcome);
            }}
          >
            {RECORDABLE_OUTCOMES.map((value) => (
              <FormControlLabel
                key={value}
                value={value}
                control={<Radio />}
                label={
                  <Box>
                    {interviewOutcomeLabels[value]}
                    <Box
                      component="span"
                      sx={{ display: 'block', typography: 'caption', color: 'text.secondary' }}
                    >
                      {OUTCOME_HINTS[value]}
                    </Box>
                  </Box>
                }
              />
            ))}
          </RadioGroup>
          {missing && (
            <Box sx={{ typography: 'caption', color: 'error.main', mt: 0.5 }}>Choose an outcome.</Box>
          )}
        </FormControl>
        <TextField
          label="Feedback and notes"
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
          }}
          multiline
          minRows={3}
          maxRows={10}
          helperText="Optional. What went well, questions asked, next steps."
          slotProps={{ htmlInput: { maxLength: INTERVIEW_LIMITS.notes } }}
        />
        <Alert severity="info">
          Once recorded, the outcome can&apos;t be changed and the interview can&apos;t be edited.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={isLoading}>
          Record outcome
        </Button>
      </DialogActions>
    </Box>
  );
}
