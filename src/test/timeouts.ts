/**
 * How long to wait for a lazy route's first render. Pages with the data grid or date pickers import a lot of code,
 * which a cold test worker transforms on first use.
 */
export const LAZY_PAGE_TIMEOUT = 10_000;
