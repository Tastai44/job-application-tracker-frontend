import { describe, expect, it } from 'vitest';

import { loginPathFor, safeReturnTo, withReturnTo } from './returnTo';

describe('safeReturnTo', () => {
  it.each([
    ['/applications', '/applications'],
    ['/applications?status=Offer#top', '/applications?status=Offer#top'],
  ])('accepts app path %s', (value, expected) => {
    expect(safeReturnTo(value)).toBe(expected);
  });

  it.each([
    null,
    '',
    'https://evil.example/',
    '//evil.example/path',
    '/\\evil.example',
    'javascript:alert(1)',
    '/login',
    '/register?returnTo=/x',
  ])('rejects %s', (value) => {
    expect(safeReturnTo(value)).toBeNull();
  });
});

describe('loginPathFor', () => {
  it('carries the requested page, including its query', () => {
    expect(loginPathFor({ pathname: '/companies', search: '?page=2', hash: '' })).toBe(
      '/login?returnTo=%2Fcompanies%3Fpage%3D2',
    );
  });

  it('omits returnTo for the dashboard', () => {
    expect(loginPathFor({ pathname: '/', search: '', hash: '' })).toBe('/login');
  });
});

describe('withReturnTo', () => {
  it('keeps returnTo when switching between login and register', () => {
    expect(withReturnTo('/register', '/profile')).toBe('/register?returnTo=%2Fprofile');
    expect(withReturnTo('/register', null)).toBe('/register');
  });
});
