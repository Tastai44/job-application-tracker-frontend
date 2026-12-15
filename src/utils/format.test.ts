import { describe, expect, it } from 'vitest';

import { formatDate, formatSalary, fromIsoDate, toIsoDate } from './format';

describe('calendar dates', () => {
  it('formats a yyyy-MM-dd date as that same day in any time zone', () => {
    // Parsing "2026-03-01" with new Date() would give 1 March UTC, which is 28 Feb in the Americas.
    expect(formatDate('2026-03-01')).toMatch(/^1 Mar 2026$/);
  });

  it('shows a dash for missing or malformed dates', () => {
    expect(formatDate(null)).toBe('–');
    expect(formatDate('garbage')).toBe('–');
  });

  it('converts between Date and yyyy-MM-dd in local time', () => {
    const date = fromIsoDate('2026-12-31');
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(31);
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(fromIsoDate(undefined)).toBeNull();
  });
});

describe('formatSalary', () => {
  it('formats a range, a single bound or nothing', () => {
    expect(formatSalary({ min: 90000, max: 110000, currency: 'AUD' })).toMatch(/90,000.*110,000/);
    expect(formatSalary({ min: 90000, max: null, currency: 'AUD' })).toMatch(/^From .*90,000/);
    expect(formatSalary({ min: null, max: 120000, currency: 'USD' })).toMatch(/^Up to .*120,000/);
    expect(formatSalary({ min: null, max: null, currency: 'AUD' })).toBe('–');
    expect(formatSalary(null)).toBe('–');
  });
});
