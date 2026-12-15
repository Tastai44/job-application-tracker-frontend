/** Every URL the app links to, in one place. Use these instead of string literals in links and redirects. */
export const paths = {
  dashboard: '/',
  applications: '/applications',
  companies: '/companies',
  interviews: '/interviews',
  profile: '/profile',
  settings: '/settings',
  login: '/login',
  register: '/register',
} as const;

const id = (value: string) => encodeURIComponent(value);

/** Links to individual records. */
export const recordPaths = {
  company: (companyId: string) => `${paths.companies}/${id(companyId)}`,
  application: (applicationId: string) => `${paths.applications}/${id(applicationId)}`,
  newApplication: (companyId?: string) =>
    companyId ? `${paths.applications}/new?companyId=${id(companyId)}` : `${paths.applications}/new`,
  editApplication: (applicationId: string) => `${paths.applications}/${id(applicationId)}/edit`,
};

/** Metadata the layout reads from matched routes (`handle`) to build the page title and breadcrumbs. */
export interface RouteHandle {
  title: string;
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && typeof (value as RouteHandle).title === 'string';
}
