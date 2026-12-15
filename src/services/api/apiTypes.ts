/**
 * Readable aliases for the DTOs generated from the backend's OpenAPI document (`npm run gen:api`).
 * Import API types from here, never redeclare them by hand: when the backend changes, regenerating
 * `schema.d.ts` surfaces every affected usage as a type error.
 */
import type { components, paths } from './schema';

type Schemas = components['schemas'];

// Enums (sent and received as strings)
export type ApplicationStatus = Schemas['ApplicationStatus'];
export type EmploymentType = Schemas['EmploymentType'];
export type WorkMode = Schemas['WorkMode'];
export type InterviewType = Schemas['InterviewType'];
export type InterviewOutcome = Schemas['InterviewOutcome'];

// Auth
export type UserDto = Schemas['UserDto'];
export type AuthResponse = Schemas['AuthResponse'];
export type LoginRequest = Schemas['LoginRequest'];
export type RegisterRequest = Schemas['RegisterRequest'];

// Companies
export type CompanyDto = Schemas['CompanyDto'];
export type CompanyRefDto = Schemas['CompanyRefDto'];
export type CreateCompanyRequest = Schemas['CreateCompanyRequest'];
export type UpdateCompanyRequest = Schemas['UpdateCompanyRequest'];
export type CompanySort = NonNullable<
  NonNullable<paths['/api/companies']['get']['parameters']['query']>['Sort']
>;

// Job applications
export type JobApplicationSummaryDto = Schemas['JobApplicationSummaryDto'];
export type JobApplicationDto = Schemas['JobApplicationDto'];
export type SalaryDto = NonNullable<Schemas['SalaryDto']>;
export type StatusChangeDto = Schemas['StatusChangeDto'];
export type CreateJobApplicationRequest = Schemas['CreateJobApplicationRequest'];
export type UpdateJobApplicationRequest = Schemas['UpdateJobApplicationRequest'];
export type ChangeStatusRequest = Schemas['ChangeStatusRequest'];
export type UpdateNotesRequest = Schemas['UpdateNotesRequest'];
export type ApplicationSort = NonNullable<
  NonNullable<paths['/api/applications']['get']['parameters']['query']>['Sort']
>;

// Interviews
export type InterviewDto = Schemas['InterviewDto'];
export type InterviewListItemDto = Schemas['InterviewListItemDto'];
export type ScheduleInterviewRequest = Schemas['ScheduleInterviewRequest'];
export type UpdateInterviewRequest = Schemas['UpdateInterviewRequest'];
export type RecordInterviewOutcomeRequest = Schemas['RecordInterviewOutcomeRequest'];

// Notes
export type ApplicationNoteDto = Schemas['ApplicationNoteDto'];
export type ApplicationNoteRequest = Schemas['ApplicationNoteRequest'];

// Dashboard
export type DashboardDto = Schemas['DashboardDto'];
export type StatusCountDto = Schemas['StatusCountDto'];
export type MonthlyCountDto = Schemas['MonthlyCountDto'];

// Errors
export type ProblemDetails = Schemas['ProblemDetails'];
export type ValidationProblemDetails = Schemas['ValidationProblemDetails'];

/**
 * The backend's paged envelope. The computed members (`totalPages`, `hasNextPage`, `hasPreviousPage`) are always
 * serialized, though the generated schema marks them optional.
 */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** Common paging arguments for list endpoints (`pageSize` is 1–100 on the backend). */
export interface PageArgs {
  page?: number;
  pageSize?: number;
}
