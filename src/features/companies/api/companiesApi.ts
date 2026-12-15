import type {
  CompanyDto,
  CompanySort,
  CreateCompanyRequest,
  PagedResult,
  UpdateCompanyRequest,
} from '@/services/api/apiTypes';
import { baseApi } from '@/services/api/baseApi';

export interface CompanyListArgs {
  search?: string;
  industry?: string;
  sort?: CompanySort;
  descending?: boolean;
  page?: number;
  pageSize?: number;
}

const LIST = 'LIST' as const;

export const companiesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listCompanies: build.query<PagedResult<CompanyDto>, CompanyListArgs>({
      query: (params) => ({ url: '/api/companies', params: { ...params } }),
      providesTags: (result) => [
        { type: 'Company', id: LIST },
        ...(result?.items.map(({ id }) => ({ type: 'Company' as const, id })) ?? []),
      ],
    }),
    getCompany: build.query<CompanyDto, string>({
      query: (id) => `/api/companies/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Company', id }],
    }),
    createCompany: build.mutation<CompanyDto, CreateCompanyRequest>({
      query: (body) => ({ url: '/api/companies', method: 'POST', body }),
      invalidatesTags: [{ type: 'Company', id: LIST }],
    }),
    updateCompany: build.mutation<CompanyDto, { id: string; body: UpdateCompanyRequest }>({
      query: ({ id, body }) => ({ url: `/api/companies/${encodeURIComponent(id)}`, method: 'PUT', body }),
      // Applications show the company's name, so their lists refresh too.
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Company', id },
        { type: 'Company', id: LIST },
        { type: 'Application', id: LIST },
      ],
    }),
    deleteCompany: build.mutation<null, string>({
      query: (id) => ({ url: `/api/companies/${encodeURIComponent(id)}`, method: 'DELETE' }),
      // Not the company's own tag: refetching it would only 404 on the page being left.
      invalidatesTags: (_result, error) => (error ? [] : [{ type: 'Company', id: LIST }]),
    }),
  }),
});

export const {
  useListCompaniesQuery,
  useGetCompanyQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
} = companiesApi;
