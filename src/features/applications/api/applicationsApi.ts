import type {
  ApplicationSort,
  ApplicationStatus,
  ChangeStatusRequest,
  CreateJobApplicationRequest,
  EmploymentType,
  JobApplicationDto,
  JobApplicationSummaryDto,
  PagedResult,
  UpdateJobApplicationRequest,
  WorkMode,
} from '@/services/api/apiTypes';
import { type ApiTagType, baseApi } from '@/services/api/baseApi';

export interface ApplicationListArgs {
  status?: ApplicationStatus[];
  companyId?: string;
  workMode?: WorkMode;
  employmentType?: EmploymentType;
  /** `yyyy-MM-dd`, inclusive. Setting either date excludes applications never applied for (Wishlist). */
  appliedFrom?: string;
  appliedTo?: string;
  search?: string;
  openOnly?: boolean;
  sort?: ApplicationSort;
  descending?: boolean;
  page?: number;
  pageSize?: number;
}

const LIST = 'LIST' as const;
interface Tag {
  type: ApiTagType;
  id: string;
}

/**
 * Everything one application's change can affect: the application, every application list, its company (whose
 * application count changes) and the dashboard. Interviews too, since closing an application cancels them.
 */
function affectedBy(application: Pick<JobApplicationDto, 'id' | 'company'> | undefined, id?: string): Tag[] {
  const tags: Tag[] = [
    { type: 'Application', id: LIST },
    { type: 'Company', id: LIST },
    { type: 'Dashboard', id: LIST },
    { type: 'Interview', id: LIST },
  ];
  const appId = application?.id ?? id;
  if (appId) tags.push({ type: 'Application', id: appId });
  if (application) tags.push({ type: 'Company', id: application.company.id });
  return tags;
}

export const applicationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listApplications: build.query<PagedResult<JobApplicationSummaryDto>, ApplicationListArgs>({
      query: (params) => ({ url: '/api/applications', params: { ...params } }),
      providesTags: (result) => [
        { type: 'Application', id: LIST },
        ...(result?.items.map(({ id }) => ({ type: 'Application' as const, id })) ?? []),
      ],
    }),
    getApplication: build.query<JobApplicationDto, string>({
      query: (id) => `/api/applications/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Application', id }],
    }),
    createApplication: build.mutation<JobApplicationDto, CreateJobApplicationRequest>({
      query: (body) => ({ url: '/api/applications', method: 'POST', body }),
      invalidatesTags: (result) => (result ? affectedBy(result) : []),
    }),
    updateApplication: build.mutation<
      JobApplicationDto,
      { id: string; body: UpdateJobApplicationRequest; previousCompanyId?: string }
    >({
      query: ({ id, body }) => ({ url: `/api/applications/${encodeURIComponent(id)}`, method: 'PUT', body }),
      invalidatesTags: (result, _error, { id, previousCompanyId }) => {
        if (!result) return [{ type: 'Application', id }];
        const tags = affectedBy(result);
        // Moving to another company changes both companies' counts.
        if (previousCompanyId) tags.push({ type: 'Company', id: previousCompanyId });
        return tags;
      },
    }),
    changeApplicationStatus: build.mutation<JobApplicationDto, { id: string; body: ChangeStatusRequest }>({
      query: ({ id, body }) => ({
        url: `/api/applications/${encodeURIComponent(id)}/status`,
        method: 'POST',
        body,
      }),
      // On a 409 (e.g. the status changed elsewhere) refetch, so the menu shows the real allowed statuses.
      invalidatesTags: (result, _error, { id }) =>
        result ? affectedBy(result) : [{ type: 'Application', id }],
    }),
    updateApplicationNotes: build.mutation<JobApplicationDto, { id: string; notes: string | null }>({
      query: ({ id, notes }) => ({
        url: `/api/applications/${encodeURIComponent(id)}/notes`,
        method: 'PUT',
        body: { notes },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Application', id }],
    }),
    deleteApplication: build.mutation<null, { id: string; companyId: string }>({
      query: ({ id }) => ({ url: `/api/applications/${encodeURIComponent(id)}`, method: 'DELETE' }),
      // Not the application's own tag: refetching it would only 404 on the page being left.
      invalidatesTags: (_result, error, { companyId }) =>
        error
          ? []
          : [
              { type: 'Application', id: LIST },
              { type: 'Company', id: LIST },
              { type: 'Company', id: companyId },
              { type: 'Dashboard', id: LIST },
              { type: 'Interview', id: LIST },
            ],
    }),
  }),
});

export const {
  useListApplicationsQuery,
  useGetApplicationQuery,
  useCreateApplicationMutation,
  useUpdateApplicationMutation,
  useChangeApplicationStatusMutation,
  useUpdateApplicationNotesMutation,
  useDeleteApplicationMutation,
} = applicationsApi;
