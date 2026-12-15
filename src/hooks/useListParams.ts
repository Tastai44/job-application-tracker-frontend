import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { type ParamSpec, type ParamValues, parseParams, serializeParams } from '@/utils/listParams';

interface UpdateOptions {
  /** Keep the current page (paging itself, or a change that can't move rows). Default: back to page 1. */
  keepPage?: boolean;
  /** Replace the history entry, e.g. while typing in a search box. */
  replace?: boolean;
}

/**
 * List state (paging, sorting, filters) stored in the URL, so a list view can be bookmarked, shared, reloaded and
 * navigated with back/forward. The spec must have a `page` key; any change other than paging resets it to 1, so a
 * narrower filter never lands on an empty page 7.
 */
export function useListParams<S extends ParamSpec & { page: ParamSpec[string] }>(spec: S) {
  const [searchParams, setSearchParams] = useSearchParams();
  const values = useMemo(() => parseParams(spec, searchParams), [spec, searchParams]);

  const update = useCallback(
    (patch: Partial<ParamValues<S>>, { keepPage = false, replace = false }: UpdateOptions = {}) => {
      setSearchParams(
        (current) => {
          const merged = { ...parseParams(spec, current), ...patch } as ParamValues<S>;
          if (!keepPage && !('page' in patch))
            (merged as Record<string, unknown>).page = spec.page.defaultValue;
          return serializeParams(spec, merged, current);
        },
        { replace },
      );
    },
    [spec, setSearchParams],
  );

  const reset = useCallback(() => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const key of Object.keys(spec)) next.delete(key);
        return next;
      },
      { replace: false },
    );
  }, [spec, setSearchParams]);

  return [values, update, reset] as const;
}
