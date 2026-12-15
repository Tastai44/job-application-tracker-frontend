type Scalar = string | number | boolean;

export type QueryParamValue = Scalar | readonly Scalar[] | null | undefined;

export type QueryParams = Readonly<Record<string, QueryParamValue>>;

/**
 * Serializes query parameters the way ASP.NET Core model binding expects them:
 * arrays become repeated keys (`status=Applied&status=Interviewing`), not comma-joined values, and
 * `undefined`, `null` and empty strings are left out so the backend applies its own defaults.
 */
export function toQueryString(params: QueryParams): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    const values: readonly Scalar[] = Array.isArray(value) ? value : [value as Scalar];
    for (const item of values) {
      const text = String(item);
      if (text.trim() === '') continue;
      search.append(key, text);
    }
  }

  return search.toString();
}
