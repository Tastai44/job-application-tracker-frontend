import { useEffect } from 'react';
import { useMatches } from 'react-router';

import { APP_NAME } from '@/config/app';
import { isRouteHandle } from '@/routes/paths';

/** The deepest matched route's `handle.title`, also set as the document title ("Title · Job Tracker"). */
export function usePageTitle(): string | undefined {
  const pageTitle = useMatches()
    .map((match) => match.handle)
    .filter(isRouteHandle)
    .at(-1)?.title;

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
  }, [pageTitle]);

  return pageTitle;
}
