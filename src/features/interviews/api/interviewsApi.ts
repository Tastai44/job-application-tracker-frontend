import type {
  InterviewDto,
  InterviewListItemDto,
  InterviewOutcome,
  InterviewType,
  PagedResult,
  RecordInterviewOutcomeRequest,
  ScheduleInterviewRequest,
  UpdateInterviewRequest,
} from '@/services/api/apiTypes';
import { type ApiTagType, baseApi } from '@/services/api/baseApi';

export interface InterviewListArgs {
  /** UTC ISO date-time, inclusive. */
  from?: string;
  /** UTC ISO date-time, exclusive. */
  to?: string;
  outcome?: InterviewOutcome[];
  type?: InterviewType[];
  applicationId?: string;
  companyId?: string;
  descending?: boolean;
  page?: number;
  pageSize?: number;
}

export interface UpcomingInterviewArgs {
  /** How far ahead to look, 1–365. */
  days?: number;
  page?: number;
  pageSize?: number;
}

const LIST = 'LIST' as const;
interface Tag {
  type: ApiTagType;
  id: string;
}

/**
 * What an interview change can affect: its application (which embeds its interviews, and whose status moves to
 * Interviewing with the first one), every application list (status and "recently updated" order), every
 * interview list and the dashboard.
 */
function affectedBy(applicationId: string): Tag[] {
  return [
    { type: 'Application', id: applicationId },
    { type: 'Application', id: LIST },
    { type: 'Interview', id: LIST },
    { type: 'Dashboard', id: LIST },
  ];
}

const base = (applicationId: string) => `/api/applications/${encodeURIComponent(applicationId)}/interviews`;
const one = (applicationId: string, interviewId: string) =>
  `${base(applicationId)}/${encodeURIComponent(interviewId)}`;

export const interviewsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listInterviews: build.query<PagedResult<InterviewListItemDto>, InterviewListArgs>({
      query: (params) => ({ url: '/api/interviews', params: { ...params } }),
      providesTags: [{ type: 'Interview', id: LIST }],
    }),
    listUpcomingInterviews: build.query<PagedResult<InterviewListItemDto>, UpcomingInterviewArgs>({
      query: (params) => ({ url: '/api/interviews/upcoming', params: { ...params } }),
      providesTags: [{ type: 'Interview', id: LIST }],
    }),
    scheduleInterview: build.mutation<
      InterviewDto,
      { applicationId: string; body: ScheduleInterviewRequest }
    >({
      query: ({ applicationId, body }) => ({ url: base(applicationId), method: 'POST', body }),
      // A 409 can mean the application changed elsewhere (e.g. closed): refetch it so the page tells the truth.
      invalidatesTags: (result, _error, { applicationId }) =>
        result ? affectedBy(applicationId) : [{ type: 'Application', id: applicationId }],
    }),
    updateInterview: build.mutation<
      InterviewDto,
      { applicationId: string; interviewId: string; body: UpdateInterviewRequest }
    >({
      query: ({ applicationId, interviewId, body }) => ({
        url: one(applicationId, interviewId),
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, _error, { applicationId }) =>
        result ? affectedBy(applicationId) : [{ type: 'Application', id: applicationId }],
    }),
    recordInterviewOutcome: build.mutation<
      InterviewDto,
      { applicationId: string; interviewId: string; body: RecordInterviewOutcomeRequest }
    >({
      query: ({ applicationId, interviewId, body }) => ({
        url: `${one(applicationId, interviewId)}/outcome`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, _error, { applicationId }) =>
        result ? affectedBy(applicationId) : [{ type: 'Application', id: applicationId }],
    }),
    deleteInterview: build.mutation<null, { applicationId: string; interviewId: string }>({
      query: ({ applicationId, interviewId }) => ({ url: one(applicationId, interviewId), method: 'DELETE' }),
      invalidatesTags: (_result, _error, { applicationId }) => affectedBy(applicationId),
    }),
  }),
});

export const {
  useListInterviewsQuery,
  useListUpcomingInterviewsQuery,
  useScheduleInterviewMutation,
  useUpdateInterviewMutation,
  useRecordInterviewOutcomeMutation,
  useDeleteInterviewMutation,
} = interviewsApi;
