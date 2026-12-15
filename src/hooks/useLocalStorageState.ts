import { useCallback, useState } from 'react';

function read<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    // Storage disabled (private mode, quota) or corrupt value: fall back silently.
    return fallback;
  }
}

/**
 * `useState` that survives reloads, for small UI preferences only (never tokens or personal data).
 * The value is validated on read, so a stale or tampered entry can't put the UI in an invalid state.
 */
export function useLocalStorageState<T>(key: string, fallback: T, isValid: (value: unknown) => value is T) {
  const [value, setValue] = useState<T>(() => read(key, fallback, isValid));

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Not persisted, but the in-memory value still updates.
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update] as const;
}

export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
