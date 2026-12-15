import { describe, expect, it } from 'vitest';

import { evaluateMediaQuery, MOBILE_WIDTH, setViewportWidth } from './viewport';

describe('evaluateMediaQuery (test helper)', () => {
  it('evaluates min-width and max-width against the viewport', () => {
    expect(evaluateMediaQuery('@media (min-width:900px)')).toBe(true);
    setViewportWidth(MOBILE_WIDTH);
    expect(evaluateMediaQuery('@media (min-width:900px)')).toBe(false);
    expect(evaluateMediaQuery('(max-width: 599.95px)')).toBe(true);
    expect(evaluateMediaQuery('(min-width:0px) and (max-width:599.95px)')).toBe(true);
  });

  it('does not match non-width queries', () => {
    expect(evaluateMediaQuery('(prefers-color-scheme: dark)')).toBe(false);
  });
});
