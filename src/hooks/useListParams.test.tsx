import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';

import { boolParam, intParam, stringParam } from '@/utils/listParams';

import { useListParams } from './useListParams';

const spec = { page: intParam(1), search: stringParam(), openOnly: boolParam(false) };

function setup(initial: string) {
  let wrapperRouter: ReturnType<typeof createMemoryRouter> | undefined;
  const result = renderHook(
    () => {
      const [values, update, reset] = useListParams(spec);
      return { values, update, reset, location: useLocation() };
    },
    {
      wrapper: ({ children }: { children: ReactNode }) => {
        wrapperRouter ??= createMemoryRouter([{ path: '*', element: children }], {
          initialEntries: [initial],
        });
        return <RouterProvider router={wrapperRouter} />;
      },
    },
  );
  return result;
}

describe('useListParams', () => {
  it('reads the list state from the URL', () => {
    const { result } = setup('/companies?page=3&search=acme');

    expect(result.current.values).toEqual({ page: 3, search: 'acme', openOnly: false });
  });

  it('goes back to page 1 when a filter changes', () => {
    const { result } = setup('/companies?page=3');

    act(() => {
      result.current.update({ openOnly: true });
    });

    expect(result.current.location.search).toBe('?openOnly=true');
  });

  it('keeps the page when paging, or when asked to', () => {
    const { result } = setup('/companies?page=3');

    act(() => {
      result.current.update({ page: 4 });
    });
    expect(result.current.values.page).toBe(4);

    act(() => {
      result.current.update({ search: 'x' }, { keepPage: true });
    });
    expect(result.current.location.search).toBe('?page=4&search=x');
  });

  it('clears its own keys on reset and keeps others', () => {
    const { result } = setup('/companies?page=2&search=x&view=cards');

    act(() => {
      result.current.reset();
    });

    expect(result.current.location.search).toBe('?view=cards');
  });
});
