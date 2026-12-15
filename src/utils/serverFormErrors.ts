import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { type ApiError, toApiError } from '@/services/api/errors';

/**
 * Puts an API error's field errors (ASP.NET Core validation, keyed by camelCase property path) on the matching
 * form fields. Returns the normalized error when something is left for a form-level message: an error with no
 * field errors, or field errors for fields the form doesn't have. Returns null when every message landed on a field.
 * `aliases` maps API keys to differently named form fields (e.g. `salary.min` → `salaryMin`).
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  aliases: Readonly<Record<string, Path<T>>> = {},
): ApiError | null {
  const apiError = toApiError(error);
  let unmatched = Object.keys(apiError.fieldErrors).length === 0;
  let focused = false;

  for (const [key, messages] of Object.entries(apiError.fieldErrors)) {
    const alias = Object.entries(aliases).find(([apiKey]) => apiKey.toLowerCase() === key.toLowerCase())?.[1];
    const field = alias ?? fields.find((name) => name.toLowerCase() === key.toLowerCase());
    if (!field || messages.length === 0) {
      unmatched = true;
      continue;
    }
    setError(field, { type: 'server', message: messages.join(' ') }, { shouldFocus: !focused });
    focused = true;
  }
  return unmatched ? apiError : null;
}

/** Form-level text for an API error, adding the wait time to rate-limit messages. */
export function formErrorMessage(apiError: ApiError): string {
  if (apiError.kind === 'rateLimited' && apiError.retryAfterSeconds) {
    const seconds = apiError.retryAfterSeconds;
    return `Too many attempts. Please try again in ${seconds} second${seconds === 1 ? '' : 's'}.`;
  }
  return apiError.message;
}
