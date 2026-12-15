/**
 * A tiny `matchMedia` for jsdom that evaluates width queries against a configurable viewport, so components using
 * `useMediaQuery(theme.breakpoints.up('md'))` can be tested at desktop and mobile sizes.
 * Supports `(min-width: Npx)`, `(max-width: Npx)` and their `and` combinations; anything else (such as
 * `prefers-color-scheme: dark`) does not match.
 */
export const DESKTOP_WIDTH = 1280;
export const MOBILE_WIDTH = 390;

let viewportWidth = DESKTOP_WIDTH;

export function setViewportWidth(width: number) {
  viewportWidth = width;
}

export function resetViewport() {
  viewportWidth = DESKTOP_WIDTH;
}

export function evaluateMediaQuery(query: string): boolean {
  const conditions = query.replace(/^@media\s*/i, '').split(/\s+and\s+/i);
  return conditions.every((condition) => {
    const match = /\(\s*(min|max)-width\s*:\s*([\d.]+)px\s*\)/i.exec(condition);
    if (!match) return false;
    const [, kind, value] = match;
    const limit = Number(value);
    return kind?.toLowerCase() === 'min' ? viewportWidth >= limit : viewportWidth <= limit;
  });
}
