import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Pencil, Trash2 } from 'lucide-react';
import { useSnackbar } from 'notistack';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import type { ApplicationNoteDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { formatDateTime } from '@/utils/format';

import {
  useAddNoteMutation,
  useDeleteNoteMutation,
  useListNotesQuery,
  useUpdateNoteMutation,
} from '../api/notesApi';

/** Mirrors the API's ApplicationNote content limit. */
export const NOTE_MAX_LENGTH = 4000;

/**
 * The application's timestamped note log (calls, follow-ups, feedback), newest first. Separate from the single
 * description field, and still editable after the application is closed.
 */
export function NoteLogCard({ applicationId }: { applicationId: string }) {
  const { enqueueSnackbar } = useSnackbar();
  const { data: notes, error, isLoading, isFetching, refetch } = useListNotesQuery(applicationId);
  const [deleteNote, { isLoading: deletingNow }] = useDeleteNoteMutation();
  const [deleting, setDeleting] = useState<ApplicationNoteDto | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteNote({ applicationId, noteId: deleting.id }).unwrap();
      enqueueSnackbar('Note deleted.', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(toApiError(err).message, { variant: 'error' });
    }
    setDeleting(null);
  };

  return (
    <Card component="section" aria-labelledby="note-log-heading">
      <CardContent>
        <Typography id="note-log-heading" variant="h6" component="h2" sx={{ mb: 0.5 }}>
          Notes
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          A dated log of calls, follow-ups and feedback.
        </Typography>

        <NoteEditor applicationId={applicationId} />

        <Box sx={{ mt: 2 }}>
          {isLoading ? (
            <Box role="status" aria-label="Loading notes…" sx={{ display: 'grid', gap: 1 }}>
              <Skeleton width="40%" />
              <Skeleton />
              <Skeleton width="80%" />
            </Box>
          ) : error || !notes ? (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void refetch()} disabled={isFetching}>
                  Try again
                </Button>
              }
            >
              Couldn&apos;t load notes. {toApiError(error).message}
            </Alert>
          ) : notes.length === 0 ? (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No notes yet.
            </Typography>
          ) : (
            <Box
              component="ol"
              aria-label="Notes, newest first"
              sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 2 }}
            >
              {notes.map((note) => (
                <Box component="li" key={note.id} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5 }}>
                  {editingId === note.id ? (
                    <NoteEditor
                      applicationId={applicationId}
                      note={note}
                      onDone={() => {
                        setEditingId(null);
                      }}
                    />
                  ) : (
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>
                          <time dateTime={note.createdAtUtc}>{formatDateTime(note.createdAtUtc)}</time>
                          {note.updatedAtUtc && ` · edited ${formatDateTime(note.updatedAtUtc)}`}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                          {note.content}
                        </Typography>
                      </Box>
                      <Tooltip title="Edit note">
                        <IconButton
                          size="small"
                          aria-label={`Edit note from ${formatDateTime(note.createdAtUtc)}`}
                          onClick={() => {
                            setEditingId(note.id);
                          }}
                        >
                          <Pencil size={16} aria-hidden />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete note">
                        <IconButton
                          size="small"
                          aria-label={`Delete note from ${formatDateTime(note.createdAtUtc)}`}
                          onClick={() => {
                            setDeleting(note);
                          }}
                        >
                          <Trash2 size={16} aria-hidden />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </CardContent>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this note?"
        description="The note will be removed from the log. This can't be undone."
        confirmLabel="Delete note"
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

interface NoteEditorProps {
  applicationId: string;
  /** Edit this note; omit for the "add a note" box. */
  note?: ApplicationNoteDto;
  onDone?: () => void;
}

function NoteEditor({ applicationId, note, onDone }: NoteEditorProps) {
  const { enqueueSnackbar } = useSnackbar();
  const [addNote, addState] = useAddNoteMutation();
  const [updateNote, updateState] = useUpdateNoteMutation();
  const saving = addState.isLoading || updateState.isLoading;
  const [content, setContent] = useState(note?.content ?? '');
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!note;
  const empty = content.trim() === '';

  const save = async () => {
    if (empty) {
      setError('Write something first.');
      return;
    }
    setError(null);
    try {
      if (note) {
        await updateNote({ applicationId, noteId: note.id, content: content.trim() }).unwrap();
        enqueueSnackbar('Note updated.', { variant: 'success' });
        onDone?.();
      } else {
        await addNote({ applicationId, content: content.trim() }).unwrap();
        enqueueSnackbar('Note added.', { variant: 'success' });
        setContent('');
      }
    } catch (err) {
      setError(toApiError(err).message);
    }
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      sx={{ display: 'grid', gap: 1 }}
    >
      {error && !empty && <Alert severity="error">{error}</Alert>}
      <TextField
        label={isEdit ? 'Edit note' : 'Add a note'}
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
        }}
        multiline
        minRows={isEdit ? 3 : 2}
        maxRows={12}
        autoFocus={isEdit}
        error={!!error && empty}
        helperText={
          error && empty
            ? error
            : content.length > NOTE_MAX_LENGTH * 0.9
              ? `${content.length.toLocaleString()} / ${NOTE_MAX_LENGTH.toLocaleString()}`
              : undefined
        }
        slotProps={{ htmlInput: { maxLength: NOTE_MAX_LENGTH } }}
      />
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
        {isEdit && (
          <Button onClick={onDone} disabled={saving}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant={isEdit ? 'contained' : 'outlined'} size="small" loading={saving}>
          {isEdit ? 'Save note' : 'Add note'}
        </Button>
      </Box>
    </Box>
  );
}
