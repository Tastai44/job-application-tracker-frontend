const LOCALE = 'en-AU';

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const percentFormat = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 });

/** 1234 → "1,234". */
export function formatNumber(value: number): string {
  return integerFormat.format(value);
}

/** A 0–1 fraction as a whole percentage: 0.4567 → "46%". Null (no data yet) → "–". */
export function formatPercent(fraction: number | null): string {
  return fraction === null ? '–' : percentFormat.format(fraction);
}

const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/**
 * A calendar date from the API (`yyyy-MM-dd`, no time zone) → "14 Dec 2026". Parsed as a local date, so it never
 * shifts by a day the way `new Date('2026-12-14')` (UTC midnight) can.
 */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '–';
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '–';
  return dateFormat.format(new Date(y, m - 1, d));
}

/** A UTC timestamp from the API → local date and time, "14 Dec 2026, 3:30 pm". */
export function formatDateTime(isoUtc: string | null | undefined): string {
  if (!isoUtc) return '–';
  const date = new Date(isoUtc);
  return Number.isNaN(date.getTime()) ? '–' : dateTimeFormat.format(date);
}

const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
const dayHeadingFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const monthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });

/** A UTC timestamp → local time of day, "3:30 pm". */
export function formatTime(isoUtc: string): string {
  const date = new Date(isoUtc);
  return Number.isNaN(date.getTime()) ? '–' : timeFormat.format(date);
}

/** A local date → "Monday 21 December 2026", for headings over a day's items. */
export function formatDayHeading(date: Date): string {
  return dayHeadingFormat.format(date);
}

/** A local date → "December 2026". */
export function formatMonth(date: Date): string {
  return monthFormat.format(date);
}

/** A UTC timestamp → its local calendar date, "14 Dec 2026". */
export function formatDateOfTimestamp(isoUtc: string | null | undefined): string {
  if (!isoUtc) return '–';
  const date = new Date(isoUtc);
  return Number.isNaN(date.getTime()) ? '–' : dateFormat.format(date);
}

/** Today's local date as `yyyy-MM-dd`, the API's DateOnly format. */
export function todayIsoDate(now = new Date()): string {
  return toIsoDate(now);
}

export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `yyyy-MM-dd` → a local Date (for date pickers), or null. */
export function fromIsoDate(isoDate: string | null | undefined): Date | null {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    // An ISO-shaped code the browser doesn't know.
    return `${currency.toUpperCase()} ${integerFormat.format(amount)}`;
  }
}

/** A salary range → "A$90,000 – A$110,000", "From A$90,000", "Up to A$110,000", or "–". */
export function formatSalary(
  salary: { min: number | null; max: number | null; currency: string } | null,
): string {
  if (!salary || (salary.min === null && salary.max === null)) return '–';
  const { min, max, currency } = salary;
  if (min !== null && max !== null)
    return min === max ? money(min, currency) : `${money(min, currency)} – ${money(max, currency)}`;
  if (min !== null) return `From ${money(min, currency)}`;
  return `Up to ${money(max ?? 0, currency)}`;
}
