import { z } from 'zod';

import type { CompanyDto, CreateCompanyRequest } from '@/services/api/apiTypes';
import { emptyToNull, isHttpUrl, normalizeWebUrl } from '@/utils/url';

/** Mirrors the API's CompanyValidators. */
export const COMPANY_LIMITS = {
  name: 200,
  website: 2048,
  industry: 100,
  location: 200,
  notes: 4000,
} as const;

const maxText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use at most ${max} characters.` });

export const companySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Enter the company name.' })
    .max(COMPANY_LIMITS.name, {
      error: `Use at most ${COMPANY_LIMITS.name} characters.`,
    }),
  website: maxText(COMPANY_LIMITS.website).refine((v) => v === '' || isHttpUrl(normalizeWebUrl(v)), {
    error: 'Enter a web address, such as acme.com or https://acme.com.',
  }),
  industry: maxText(COMPANY_LIMITS.industry),
  location: maxText(COMPANY_LIMITS.location),
  notes: maxText(COMPANY_LIMITS.notes),
});
export type CompanyFormValues = z.infer<typeof companySchema>;

export function companyFormValues(company?: CompanyDto | null): CompanyFormValues {
  return {
    name: company?.name ?? '',
    website: company?.website ?? '',
    industry: company?.industry ?? '',
    location: company?.location ?? '',
    notes: company?.notes ?? '',
  };
}

export function toCompanyRequest(values: CompanyFormValues): CreateCompanyRequest {
  const website = emptyToNull(values.website);
  return {
    name: values.name.trim(),
    website: website === null ? null : normalizeWebUrl(website),
    industry: emptyToNull(values.industry),
    location: emptyToNull(values.location),
    notes: emptyToNull(values.notes),
  };
}
