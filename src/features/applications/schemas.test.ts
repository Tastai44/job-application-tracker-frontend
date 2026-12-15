import { describe, expect, it } from 'vitest';

import type { JobApplicationDto } from '@/services/api/apiTypes';

import {
  type ApplicationFormValues,
  applicationFormValues,
  applicationSchema,
  toCreateRequest,
  toUpdateRequest,
} from './schemas';

const company = { id: '0f8fad5b-d9cb-469f-a165-70867728950e', name: 'Acme' };
const valid: ApplicationFormValues = { ...applicationFormValues(null, company), jobTitle: 'Engineer' };
const messages = (values: Partial<ApplicationFormValues>) =>
  applicationSchema
    .safeParse({ ...valid, ...values })
    .error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('applicationSchema', () => {
  it('accepts the minimum: a company and a title', () => {
    expect(messages({})).toEqual([]);
  });

  it('requires a company and a title', () => {
    expect(messages({ company: null, jobTitle: ' ' })).toEqual([
      'company: Choose a company, or add a new one.',
      'jobTitle: Enter the job title.',
    ]);
  });

  it('checks salary amounts, their order and the currency', () => {
    expect(messages({ salaryMin: '95,000.50', salaryMax: '120000' })).toEqual([]);
    expect(messages({ salaryMin: 'lots' })).toEqual([
      'salaryMin: Enter an amount, such as 95000 or 95000.50.',
    ]);
    expect(messages({ salaryMin: '1.234' })).toHaveLength(1);
    expect(messages({ salaryMin: '100', salaryMax: '99' })).toEqual([
      'salaryMax: Must be at least the minimum.',
    ]);
    expect(messages({ currency: 'AU' })).toEqual(['currency: Use a 3-letter currency code, such as AUD.']);
  });

  it('rejects an applied date in the future, tolerating tomorrow for time zones', () => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const later = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
    expect(messages({ appliedOn: tomorrow })).toEqual([]);
    expect(messages({ appliedOn: later })).toEqual(["appliedOn: The applied date can't be in the future."]);
    expect(messages({ appliedOn: new Date('invalid') })).toEqual(['appliedOn: Enter a valid date.']);
  });
});

describe('request mapping', () => {
  it('builds a create request with nulls for blanks and a yyyy-MM-dd applied date', () => {
    expect(
      toCreateRequest({
        ...valid,
        jobUrl: 'acme.com/jobs/1',
        salaryMin: '90,000',
        currency: 'aud',
        appliedOn: new Date(2026, 2, 1),
      }),
    ).toEqual({
      companyId: company.id,
      jobTitle: 'Engineer',
      jobUrl: 'https://acme.com/jobs/1',
      location: null,
      workMode: 'Unspecified',
      employmentType: 'Unspecified',
      salary: { min: 90000, max: null, currency: 'AUD' },
      notes: null,
      appliedOn: '2026-03-01',
    });
  });

  it('sends no salary when both amounts are empty, and no applied date on update', () => {
    const request = toUpdateRequest({ ...valid, appliedOn: new Date() });
    expect(request.salary).toBeNull();
    expect(request).not.toHaveProperty('appliedOn');
  });

  it('prefills the form from an application', () => {
    const application = {
      company,
      jobTitle: 'Dev',
      jobUrl: null,
      location: 'Perth',
      workMode: 'Remote',
      employmentType: 'Contract',
      salary: { min: 100, max: null, currency: 'NZD' },
      appliedOn: '2026-02-03',
      notes: null,
    } as unknown as JobApplicationDto;

    expect(applicationFormValues(application)).toMatchObject({
      company,
      jobTitle: 'Dev',
      jobUrl: '',
      location: 'Perth',
      salaryMin: '100',
      salaryMax: '',
      currency: 'NZD',
      appliedOn: new Date(2026, 1, 3),
    });
  });
});
