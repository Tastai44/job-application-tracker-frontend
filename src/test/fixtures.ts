import type { CompanyDto, JobApplicationDto, JobApplicationSummaryDto } from '@/services/api/apiTypes';

/** API records for component tests, shaped as the OpenAPI document describes them. */

export const COMPANY_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
export const APPLICATION_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

export function makeCompany(overrides: Partial<CompanyDto> = {}): CompanyDto {
  return {
    id: COMPANY_ID,
    name: 'Acme',
    website: 'https://acme.example',
    industry: 'Fintech',
    location: 'Sydney',
    notes: null,
    applicationCount: 0,
    createdAtUtc: '2026-11-02T01:00:00Z',
    updatedAtUtc: null,
    ...overrides,
  };
}

export function makeApplicationSummary(
  overrides: Partial<JobApplicationSummaryDto> = {},
): JobApplicationSummaryDto {
  return {
    id: APPLICATION_ID,
    company: { id: COMPANY_ID, name: 'Acme' },
    jobTitle: 'Frontend Engineer',
    location: 'Sydney',
    workMode: 'Hybrid',
    employmentType: 'FullTime',
    status: 'Applied',
    appliedOn: '2026-12-01',
    closedAtUtc: null,
    createdAtUtc: '2026-12-01T00:00:00Z',
    updatedAtUtc: null,
    ...overrides,
  };
}

export function makeApplication(overrides: Partial<JobApplicationDto> = {}): JobApplicationDto {
  return {
    ...makeApplicationSummary(),
    jobUrl: 'https://acme.example/jobs/1',
    salary: { min: 120000, max: 140000, currency: 'AUD' },
    notes: 'Referred by Sam.',
    isClosed: false,
    allowedNextStatuses: ['Interviewing', 'Rejected', 'Withdrawn'],
    interviews: [],
    statusHistory: [
      {
        id: '1b4e28ba-2fa1-11d2-883f-0016d3cca427',
        fromStatus: null,
        toStatus: 'Applied',
        changedAtUtc: '2026-12-01T00:00:00Z',
        note: null,
      },
    ],
    ...overrides,
  };
}
