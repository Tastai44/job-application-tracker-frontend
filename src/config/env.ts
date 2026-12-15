export interface AppEnv {
  /**
   * Prefix for every API request, without a trailing slash. Empty means "same origin as the page": in development
   * that is the Vite dev server, which proxies /api to the backend.
   */
  readonly apiBaseUrl: string;
}

const ABSOLUTE_HTTP_URL = /^https?:\/\/[^/\s]+(\/\S*)?$/i;

/**
 * Validates the raw Vite environment so a misconfigured build fails loudly at startup, not on the first request.
 * Deliberately dependency-free: this runs in the startup bundle, while Zod is only needed by lazily loaded forms.
 */
export function parseEnv(raw: Record<string, unknown>): AppEnv {
  const value = raw.VITE_API_BASE_URL ?? '';
  const apiBaseUrl = typeof value === 'string' ? value.trim() : null;

  if (apiBaseUrl === null || (apiBaseUrl !== '' && !ABSOLUTE_HTTP_URL.test(apiBaseUrl))) {
    throw new Error(
      'Invalid environment configuration:\n' +
        '- VITE_API_BASE_URL must be empty or an absolute http(s) URL, e.g. https://api.example.com',
    );
  }
  return { apiBaseUrl: apiBaseUrl.replace(/\/+$/, '') };
}

export const env: AppEnv = parseEnv(import.meta.env);
