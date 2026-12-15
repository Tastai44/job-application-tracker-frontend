import { paths } from '@/routes/paths';

export const RETURN_TO_PARAM = 'returnTo';

/**
 * Where to go after signing in. Only same-app paths are accepted, so a crafted link such as
 * `/login?returnTo=https://evil.example` (or `//evil.example`) can't send the user to another site.
 */
export function safeReturnTo(value: string | null | undefined): string | null {
  if (!value?.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  const pathname = value.split(/[?#]/, 1)[0];
  if (pathname === paths.login || pathname === paths.register) return null;
  return value;
}

/** `/login?returnTo=<current page>`; plain `/login` when the current page is the dashboard. */
export function loginPathFor(location: { pathname: string; search: string; hash: string }): string {
  const target = safeReturnTo(`${location.pathname}${location.search}${location.hash}`);
  if (!target || target === paths.dashboard) return paths.login;
  return `${paths.login}?${new URLSearchParams({ [RETURN_TO_PARAM]: target }).toString()}`;
}

/** Keeps the `returnTo` parameter when switching between the login and register pages. */
export function withReturnTo(path: string, returnTo: string | null): string {
  return returnTo ? `${path}?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo }).toString()}` : path;
}
