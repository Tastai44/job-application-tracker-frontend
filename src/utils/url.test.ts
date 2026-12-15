import { describe, expect, it } from 'vitest';

import { emptyToNull, isHttpUrl, normalizeWebUrl } from './url';

describe('normalizeWebUrl', () => {
  it('adds https:// to a bare address', () => {
    expect(normalizeWebUrl(' acme.com/jobs ')).toBe('https://acme.com/jobs');
  });

  it('leaves addresses with a scheme alone, so unsafe ones still fail validation', () => {
    expect(normalizeWebUrl('http://acme.com')).toBe('http://acme.com');
    expect(normalizeWebUrl('javascript:alert(1)')).toBe('javascript:alert(1)');
    expect(isHttpUrl(normalizeWebUrl('javascript:alert(1)'))).toBe(false);
  });
});

describe('isHttpUrl', () => {
  it.each([
    ['https://acme.com', true],
    ['http://localhost:3000/x', true],
    ['ftp://acme.com', false],
    ['https://', false],
    ['not a url', false],
  ])('%s → %s', (value, expected) => {
    expect(isHttpUrl(value)).toBe(expected);
  });
});

describe('emptyToNull', () => {
  it('turns blank text into null and trims the rest', () => {
    expect(emptyToNull('   ')).toBeNull();
    expect(emptyToNull(undefined)).toBeNull();
    expect(emptyToNull(' a ')).toBe('a');
  });
});
