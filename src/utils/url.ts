/**
 * Adds `https://` to a web address typed without a scheme ("acme.com"), as people usually do. Leaves anything
 * with a scheme alone, so `ftp:` or `javascript:` still fail validation rather than being "fixed".
 */
export function normalizeWebUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '' || /^[a-z][a-z\d+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** An absolute http(s) URL with a host, as the API requires. */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname !== '';
  } catch {
    return false;
  }
}

/** Empty or whitespace → null, otherwise trimmed. The API stores "not set" as null. */
export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}
