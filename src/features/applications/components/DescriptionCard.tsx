import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Pencil } from 'lucide-react';
import { useSnackbar } from 'notistack';
import { useState } from 'react';

import type { JobApplicationDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';

import { useUpdateApplicationNotesMutation } from '../api/applicationsApi';
import { APPLICATION_LIMITS } from '../schemas';

/**
 * The application's single description field (the API's `notes`: job description, contacts…), separate from the
 * timestamped note log. Uses the notes endpoint, so it stays editable
 * after the application is closed, when the rest of it is read-only.
 */
export function DescriptionCard({ application }: { application: JobApplicationDto }) {
  const { enqueueSnackbar } = useSnackbar();
  const [updateNotes, { isLoading }] = useUpdateApplicationNotesMutation();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const editing = draft !== null;

  const save = async () => {
    if (draft === null) return;
    setError(null);
    try {
      const notes = draft.trim() === '' ? null : draft.trim();
      await updateNotes({ id: application.id, notes }).unwrap();
      enqueueSnackbar('Description saved.', { variant: 'success' });
      setDraft(null);
    } catch (err) {
      setError(toApiError(err).message);
    }
  };

  return (
    <Card component="section" aria-labelledby="description-heading">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography id="description-heading" variant="h6" component="h2">
            Description
          </Typography>
          {!editing && (
            <Button
              size="small"
              startIcon={<Pencil size={14} aria-hidden />}
              onClick={() => {
                setDraft(application.notes ?? '');
              }}
            >
              {application.notes ? 'Edit description' : 'Add description'}
            </Button>
          )}
        </Box>
        {editing ? (
          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
            sx={{ display: 'grid', gap: 1.5 }}
          >
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Description"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              multiline
              minRows={5}
              maxRows={20}
              autoFocus
              helperText={`${draft.length.toLocaleString()} / ${APPLICATION_LIMITS.notes.toLocaleString()}`}
              slotProps={{ htmlInput: { maxLength: APPLICATION_LIMITS.notes } }}
            />
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              <Button
                onClick={() => {
                  setDraft(null);
                  setError(null);
                }}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" variant="contained" loading={isLoading}>
                Save description
              </Button>
            </Box>
          </Box>
        ) : application.notes ? (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {application.notes}
          </Typography>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            No description yet.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
