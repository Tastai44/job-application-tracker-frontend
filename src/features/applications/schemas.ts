import { z } from 'zod';

import type {
  ApplicationStatus,
  CompanyRefDto,
  CreateJobApplicationRequest,
  EmploymentType,
  JobApplicationDto,
  SalaryDto,
  UpdateJobApplicationRequest,
  WorkMode,
} from '@/services/api/apiTypes';
import { employmentTypeLabels, enumValues, workModeLabels } from '@/utils/enumLabels';
import { fromIsoDate, toIsoDate } from '@/utils/format';
import { emptyToNull, isHttpUrl, normalizeWebUrl } from '@/utils/url';

/** Mirrors the API's JobApplicationValidators. */
export const APPLICATION_LIMITS = { jobTitle: 200, jobUrl: 2048, location: 200, notes: 4000 } as const;
export const DEFAULT_CURRENCY = 'AUD';

/** Statuses that close an application (the API also returns no further statuses for them). */
export const TERMINAL_STATUSES: readonly ApplicationStatus[] = [
  'Accepted',
  'Declined',
  'Rejected',
  'Withdrawn',
];

export const WORK_MODES = enumValues(workModeLabels) as [WorkMode, ...WorkMode[]];
export const EMPLOYMENT_TYPES = enumValues(employmentTypeLabels) as [EmploymentType, ...EmploymentType[]];

/** Up to 12 digits with 2 decimals (the API's precision); thousands separators are allowed while typing. */
const MONEY = /^\d{1,10}(\.\d{1,2})?$/;
const parseMoney = (value: string): number | null => {
  const cleaned = value.replace(/[,\s]/g, '');
  return cleaned === '' ? null : Number(cleaned);
};

const maxText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use at most ${max} characters.` });
const money = z
  .string()
  .trim()
  .refine((v) => v === '' || MONEY.test(v.replace(/[,\s]/g, '')), {
    error: 'Enter an amount, such as 95000 or 95000.50.',
  });

/** The latest applied date the API accepts: tomorrow (UTC), allowing for time zones ahead of UTC. */
export function latestAppliedOn(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

export const applicationSchema = z
  .object({
    company: z
      .object({ id: z.string(), name: z.string() })
      .nullable()
      .refine((v) => v !== null, { error: 'Choose a company, or add a new one.' }),
    jobTitle: z
      .string()
      .trim()
      .min(1, { error: 'Enter the job title.' })
      .max(APPLICATION_LIMITS.jobTitle, {
        error: `Use at most ${APPLICATION_LIMITS.jobTitle} characters.`,
      }),
    jobUrl: maxText(APPLICATION_LIMITS.jobUrl).refine((v) => v === '' || isHttpUrl(normalizeWebUrl(v)), {
      error: 'Enter a web address, such as https://careers.acme.com/123.',
    }),
    location: maxText(APPLICATION_LIMITS.location),
    workMode: z.enum(WORK_MODES),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    salaryMin: money,
    salaryMax: money,
    currency: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, { error: 'Use a 3-letter currency code, such as AUD.' }),
    // A half-typed date in the picker is an Invalid Date, which z.date() rejects with this message.
    appliedOn: z
      .date({ error: 'Enter a valid date.' })
      .nullable()
      .refine((d) => d === null || d <= latestAppliedOn(), {
        error: "The applied date can't be in the future.",
      }),
    notes: maxText(APPLICATION_LIMITS.notes),
  })
  .superRefine((values, ctx) => {
    const min = parseMoney(values.salaryMin);
    const max = parseMoney(values.salaryMax);
    if (min !== null && max !== null && max < min) {
      ctx.addIssue({ code: 'custom', path: ['salaryMax'], message: 'Must be at least the minimum.' });
    }
  });

export type ApplicationFormValues = z.input<typeof applicationSchema>;

/** API validation keys that the form shows under different field names. */
export const APPLICATION_ERROR_ALIASES = {
  companyId: 'company',
  'salary.min': 'salaryMin',
  'salary.max': 'salaryMax',
  'salary.currency': 'currency',
  salary: 'salaryMin',
} as const satisfies Record<string, keyof ApplicationFormValues>;

export function applicationFormValues(
  application?: JobApplicationDto | null,
  company?: CompanyRefDto | null,
): ApplicationFormValues {
  const salary = application?.salary ?? null;
  return {
    company: application?.company ?? company ?? null,
    jobTitle: application?.jobTitle ?? '',
    jobUrl: application?.jobUrl ?? '',
    location: application?.location ?? '',
    workMode: application?.workMode ?? 'Unspecified',
    employmentType: application?.employmentType ?? 'Unspecified',
    salaryMin: salary?.min?.toString() ?? '',
    salaryMax: salary?.max?.toString() ?? '',
    currency: salary?.currency ?? DEFAULT_CURRENCY,
    appliedOn: fromIsoDate(application?.appliedOn),
    notes: application?.notes ?? '',
  };
}

function toSalary(values: ApplicationFormValues): SalaryDto | null {
  const min = parseMoney(values.salaryMin);
  const max = parseMoney(values.salaryMax);
  if (min === null && max === null) return null;
  return { min, max, currency: values.currency.trim().toUpperCase() };
}

export function toUpdateRequest(values: ApplicationFormValues): UpdateJobApplicationRequest {
  const jobUrl = emptyToNull(values.jobUrl);
  if (!values.company) throw new Error('A company is required (validated by the schema).');
  return {
    companyId: values.company.id,
    jobTitle: values.jobTitle.trim(),
    jobUrl: jobUrl === null ? null : normalizeWebUrl(jobUrl),
    location: emptyToNull(values.location),
    workMode: values.workMode,
    employmentType: values.employmentType,
    salary: toSalary(values),
    notes: emptyToNull(values.notes),
  };
}

/** With an applied date the application starts as Applied; without one, on the wishlist. */
export function toCreateRequest(values: ApplicationFormValues): CreateJobApplicationRequest {
  return { ...toUpdateRequest(values), appliedOn: values.appliedOn ? toIsoDate(values.appliedOn) : null };
}
