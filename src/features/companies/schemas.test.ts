import { describe, expect, it } from 'vitest';

import { companyFormValues, companySchema, toCompanyRequest } from './schemas';

const valid = { ...companyFormValues(), name: 'Acme' };

describe('companySchema', () => {
  it('requires a name', () => {
    const result = companySchema.safeParse({ ...valid, name: '   ' });
    expect(result.error?.issues[0]?.message).toBe('Enter the company name.');
  });

  it('accepts a website without a scheme, and rejects other schemes', () => {
    expect(companySchema.safeParse({ ...valid, website: 'acme.com' }).success).toBe(true);
    expect(companySchema.safeParse({ ...valid, website: 'ftp://acme.com' }).success).toBe(false);
  });

  it('mirrors the API length limits', () => {
    expect(companySchema.safeParse({ ...valid, name: 'x'.repeat(201) }).success).toBe(false);
    expect(companySchema.safeParse({ ...valid, industry: 'x'.repeat(101) }).success).toBe(false);
    expect(companySchema.safeParse({ ...valid, notes: 'x'.repeat(4000) }).success).toBe(true);
  });
});

describe('toCompanyRequest', () => {
  it('trims, sends blanks as null and completes the website', () => {
    expect(
      toCompanyRequest({
        name: ' Acme ',
        website: 'acme.com',
        industry: ' ',
        location: 'Sydney ',
        notes: '',
      }),
    ).toEqual({ name: 'Acme', website: 'https://acme.com', industry: null, location: 'Sydney', notes: null });
  });
});
