import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { isBoolean, useLocalStorageState } from './useLocalStorageState';

describe('useLocalStorageState', () => {
  it('uses the fallback when nothing is stored', () => {
    const { result } = renderHook(() => useLocalStorageState('key', false, isBoolean));
    expect(result.current[0]).toBe(false);
  });

  it('persists updates, including functional ones', () => {
    const { result } = renderHook(() => useLocalStorageState('key', false, isBoolean));

    act(() => {
      result.current[1]((previous) => !previous);
    });

    expect(result.current[0]).toBe(true);
    expect(window.localStorage.getItem('key')).toBe('true');
  });

  it('restores a stored value', () => {
    window.localStorage.setItem('key', 'true');
    const { result } = renderHook(() => useLocalStorageState('key', false, isBoolean));
    expect(result.current[0]).toBe(true);
  });

  it.each(['"yes"', '{not json', '42'])('ignores an invalid stored value (%s)', (stored) => {
    window.localStorage.setItem('key', stored);
    const { result } = renderHook(() => useLocalStorageState('key', false, isBoolean));
    expect(result.current[0]).toBe(false);
  });
});
