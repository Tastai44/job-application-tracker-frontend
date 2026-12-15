import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

/** What went wrong, from the UI's point of view. Drives which message, state or redirect to show. */
export type ApiErrorKind =
  | 'network'
  | 'unavailable'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'unprocessable'
  | 'rateLimited'
  | 'server'
  | 'unknown';

export interface ApiError {
  readonly kind: ApiErrorKind;
  /** HTTP status, or null when no response was received. */
  readonly status: number | null;
  /** Short heading, e.g. for an error state. */
  readonly title: string;
  /** Human-readable explanation, preferring the backend's own `detail`. */
  readonly message: string;
  /** ASP.NET Core validation errors keyed by camelCase property path (e.g. `jobTitle`, `salary.min`). */
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
  /** From the `Retry-After` header on 429 responses. */
  readonly retryAfterSeconds: number | null;
}

const TITLES: Record<ApiErrorKind, string> = {
  network: "Can't reach the server",
  unavailable: 'Service unavailable',
  validation: 'Please check your input',
  unauthorized: 'Signed out',
  forbidden: 'Not permitted',
  notFound: 'Not found',
  conflict: 'Conflict',
  unprocessable: 'Not allowed',
  rateLimited: 'Too many attempts',
  server: 'Something went wrong',
  unknown: 'Something went wrong',
};

const MESSAGES: Record<ApiErrorKind, string> = {
  network: "Can't reach the server. Check your connection, or that the API is running.",
  unavailable: 'The server is unavailable right now. Please try again shortly.',
  validation: 'Some fields need your attention.',
  unauthorized: 'Your session has expired. Please sign in again.',
  forbidden: "You don't have permission to do that.",
  notFound: "We couldn't find what you were looking for. It may have been deleted.",
  conflict: 'This change conflicts with the current data. Refresh and try again.',
  unprocessable: "This change isn't allowed in the item's current state.",
  rateLimited: 'Too many attempts. Please wait a moment and try again.',
  server: 'An unexpected error occurred on the server. Please try again.',
  unknown: 'An unexpected error occurred. Please try again.',
};

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 400) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 409) return 'conflict';
  if (status === 422) return 'unprocessable';
  if (status === 429) return 'rateLimited';
  if (status === 502 || status === 503 || status === 504) return 'unavailable';
  if (status >= 500) return 'server';
  return 'unknown';
}

interface ProblemFields {
  detail: string | null;
  fieldErrors: Record<string, string[]>;
  retryAfterSeconds: number | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the parts of an RFC 7807 problem details body (or a validation problem) that the UI uses. */
function readProblem(data: unknown): ProblemFields {
  const fields: ProblemFields = { detail: null, fieldErrors: {}, retryAfterSeconds: null };
  if (!isRecord(data)) return fields;

  if (typeof data.detail === 'string' && data.detail.trim() !== '') fields.detail = data.detail;
  if (typeof data.retryAfterSeconds === 'number') fields.retryAfterSeconds = data.retryAfterSeconds;

  if (isRecord(data.errors)) {
    for (const [key, messages] of Object.entries(data.errors)) {
      if (Array.isArray(messages)) {
        const strings = messages.filter((m): m is string => typeof m === 'string');
        if (strings.length > 0) fields.fieldErrors[key] = strings;
      }
    }
  }
  return fields;
}

function build(kind: ApiErrorKind, status: number | null, problem?: ProblemFields): ApiError {
  return {
    kind,
    status,
    title: TITLES[kind],
    message: problem?.detail ?? MESSAGES[kind],
    fieldErrors: problem?.fieldErrors ?? {},
    retryAfterSeconds: problem?.retryAfterSeconds ?? null,
  };
}

function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return isRecord(error) && 'status' in error;
}

/**
 * Normalizes any error from an RTK Query hook or `unwrap()` into one shape, so components never inspect raw
 * `FetchBaseQueryError` variants themselves.
 */
export function toApiError(error: unknown): ApiError {
  if (isFetchBaseQueryError(error)) {
    const { status } = error;
    if (typeof status === 'number') return build(kindFromStatus(status), status, readProblem(error.data));

    switch (status) {
      case 'FETCH_ERROR':
      case 'TIMEOUT_ERROR':
        return build('network', null);
      case 'PARSING_ERROR':
        // A non-JSON body, e.g. an HTML error page from a proxy. The original status still tells us what happened.
        return build(kindFromStatus(error.originalStatus), error.originalStatus);
      case 'CUSTOM_ERROR':
        return { ...build('unknown', null), message: error.error || MESSAGES.unknown };
    }
  }

  if (isRecord(error) && typeof error.message === 'string' && error.message !== '') {
    return { ...build('unknown', null), message: error.message };
  }
  return build('unknown', null);
}
