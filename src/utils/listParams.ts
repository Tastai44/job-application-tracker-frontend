/**
 * Typed codecs for list state kept in the URL query string. A value equal to its default is left out of the URL,
 * and anything unparseable (a stale bookmark, a hand-edited link) falls back to the default instead of erroring.
 */
export interface ParamCodec<V> {
  readonly defaultValue: V;
  parse(values: string[]): V;
  serialize(value: V): string[];
}

export function stringParam(defaultValue = '', maxLength = 200): ParamCodec<string> {
  return {
    defaultValue,
    parse: ([value]) => (value === undefined ? defaultValue : value.slice(0, maxLength)),
    serialize: (value) => (value === defaultValue ? [] : [value]),
  };
}

export function intParam(
  defaultValue: number,
  { min = 1, max = Number.MAX_SAFE_INTEGER } = {},
): ParamCodec<number> {
  return {
    defaultValue,
    parse: ([value]) => {
      const n = Number(value);
      return Number.isInteger(n) && n >= min && n <= max ? n : defaultValue;
    },
    serialize: (value) => (value === defaultValue ? [] : [String(value)]),
  };
}

export function oneOfParam<T extends string | number>(allowed: readonly T[], defaultValue: T): ParamCodec<T> {
  return {
    defaultValue,
    parse: ([value]) => allowed.find((a) => String(a) === value) ?? defaultValue,
    serialize: (value) => (value === defaultValue ? [] : [String(value)]),
  };
}

/** An optional choice: `undefined` when absent or invalid. */
export function optionalOneOfParam<T extends string>(allowed: readonly T[]): ParamCodec<T | undefined> {
  return {
    defaultValue: undefined,
    parse: ([value]) => allowed.find((a) => a === value),
    serialize: (value) => (value === undefined ? [] : [value]),
  };
}

/** Repeated keys (`status=A&status=B`), like the API's own array parameters. Invalid and duplicate values dropped. */
export function arrayOfParam<T extends string>(allowed: readonly T[]): ParamCodec<T[]> {
  return {
    defaultValue: [],
    parse: (values) => allowed.filter((a) => values.includes(a)),
    serialize: (value) => value,
  };
}

export function boolParam(defaultValue = false): ParamCodec<boolean> {
  return {
    defaultValue,
    parse: ([value]) => (value === 'true' ? true : value === 'false' ? false : defaultValue),
    serialize: (value) => (value === defaultValue ? [] : [String(value)]),
  };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A calendar date, `yyyy-MM-dd` (the API's DateOnly format). */
export function dateParam(): ParamCodec<string | undefined> {
  return {
    defaultValue: undefined,
    parse: ([value]) =>
      value && ISO_DATE.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined,
    serialize: (value) => (value ? [value] : []),
  };
}

/** A GUID such as a company id. */
export function idParam(): ParamCodec<string | undefined> {
  const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return {
    defaultValue: undefined,
    parse: ([value]) => (value && GUID.test(value) ? value : undefined),
    serialize: (value) => (value ? [value] : []),
  };
}

export type ParamSpec = Record<string, ParamCodec<unknown>>;
export type ParamValues<S extends ParamSpec> = {
  [K in keyof S]: S[K] extends ParamCodec<infer V> ? V : never;
};

export function parseParams<S extends ParamSpec>(spec: S, search: URLSearchParams): ParamValues<S> {
  const result: Record<string, unknown> = {};
  for (const [key, codec] of Object.entries(spec)) result[key] = codec.parse(search.getAll(key));
  return result as ParamValues<S>;
}

/** Writes the spec's keys into a copy of `base`, keeping any unrelated parameters. */
export function serializeParams<S extends ParamSpec>(
  spec: S,
  values: ParamValues<S>,
  base = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(base);
  for (const [key, codec] of Object.entries(spec)) {
    next.delete(key);
    for (const value of codec.serialize(values[key])) next.append(key, value);
  }
  return next;
}

/** Page sizes offered by list views; the API allows 1–100. */
export const PAGE_SIZES = [10, 20, 50, 100] as const;

/** Page size, limited to `PAGE_SIZES`. */
export function pageSizeParam(defaultValue = 20): ParamCodec<number> {
  return oneOfParam<number>(PAGE_SIZES, defaultValue);
}
