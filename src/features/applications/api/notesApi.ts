import type { ApplicationNoteDto } from '@/services/api/apiTypes';
import { baseApi } from '@/services/api/baseApi';

const base = (applicationId: string) => `/api/applications/${encodeURIComponent(applicationId)}/notes`;

/**
 * The timestamped note log of one application. Cached under a `Note` tag per application. A note change also
 * touches the application's "last updated" time, so application lists (sorted by recent) refresh too.
 */
export const notesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listNotes: build.query<ApplicationNoteDto[], string>({
      query: (applicationId) => base(applicationId),
      providesTags: (_result, _error, applicationId) => [{ type: 'Note', id: applicationId }],
    }),
    addNote: build.mutation<ApplicationNoteDto, { applicationId: string; content: string }>({
      query: ({ applicationId, content }) => ({
        url: base(applicationId),
        method: 'POST',
        body: { content },
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: 'Note', id: applicationId },
        { type: 'Application', id: 'LIST' },
      ],
    }),
    updateNote: build.mutation<
      ApplicationNoteDto,
      { applicationId: string; noteId: string; content: string }
    >({
      query: ({ applicationId, noteId, content }) => ({
        url: `${base(applicationId)}/${encodeURIComponent(noteId)}`,
        method: 'PUT',
        body: { content },
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: 'Note', id: applicationId },
        { type: 'Application', id: 'LIST' },
      ],
    }),
    deleteNote: build.mutation<null, { applicationId: string; noteId: string }>({
      query: ({ applicationId, noteId }) => ({
        url: `${base(applicationId)}/${encodeURIComponent(noteId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: 'Note', id: applicationId },
        { type: 'Application', id: 'LIST' },
      ],
    }),
  }),
});

export const { useListNotesQuery, useAddNoteMutation, useUpdateNoteMutation, useDeleteNoteMutation } =
  notesApi;
