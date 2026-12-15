import { describe, expect, it } from 'vitest';

import { parseEnv } from './env';

describe('parseEnv', () => {
  it('defaults to same-origin requests when the API URL is unset or empty', () => {
    expect(parseEnv({}).apiBaseUrl).toBe('');
    expect(parseEnv({ VITE_API_BASE_URL: '' }).apiBaseUrl).toBe('');
  });

  it('accepts an absolute http(s) URL and strips trailing slashes', () => {
    expect(parseEnv({ VITE_API_BASE_URL: 'https://api.example.com/' }).apiBaseUrl).toBe(
      'https://api.example.com',
    );
    expect(parseEnv({ VITE_API_BASE_URL: ' http://localhost:5037 ' }).apiBaseUrl).toBe(
      'http://localhost:5037',
    );
  });

  it('rejects a value that is not an absolute http(s) URL', () => {
    expect(() => parseEnv({ VITE_API_BASE_URL: 'localhost:5037' })).toThrow(/VITE_API_BASE_URL/);
    expect(() => parseEnv({ VITE_API_BASE_URL: 'ftp://example.com' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});
