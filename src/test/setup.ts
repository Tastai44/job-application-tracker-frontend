import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { evaluateMediaQuery, resetViewport } from './viewport';

// Vitest runs without globals, so Testing Library can't register its automatic cleanup.
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = '';
  resetViewport();
});

// jsdom has no matchMedia; MUI uses it for useMediaQuery and the "system" colour scheme.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: evaluateMediaQuery(query),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  }),
});

/**
 * In the browser, RTK Query builds `new Request('/api/...')` relative to the page. Node's Request (used under
 * jsdom) needs absolute URLs and rejects jsdom's AbortSignal, so resolve paths against jsdom's origin and drop
 * the signal. Request aborting is not under test here.
 */
const NativeRequest = globalThis.Request;
class TestRequest extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    const resolved = typeof input === 'string' ? new URL(input, window.location.origin) : input;
    const { signal: _signal, ...rest } = init ?? {};
    super(resolved, rest);
  }
}
globalThis.Request = TestRequest;
