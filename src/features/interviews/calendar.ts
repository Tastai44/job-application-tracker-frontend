import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

import type { InterviewListItemDto } from '@/services/api/apiTypes';
import { toIsoDate } from '@/utils/format';
import type { ParamCodec } from '@/utils/listParams';

/** Weeks start on Monday (en-AU). */
const WEEK = { weekStartsOn: 1 } as const;

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** A month in the URL as `yyyy-MM`; absent or invalid means the current month. */
export function monthParam(): ParamCodec<string | undefined> {
  return {
    defaultValue: undefined,
    parse: ([value]) => (value && MONTH.test(value) ? value : undefined),
    serialize: (value) => (value ? [value] : []),
  };
}

/** `yyyy-MM` → the first day of that month (local), or the current month. */
export function monthStart(month: string | undefined, now = new Date()): Date {
  const match = month ? MONTH.exec(month) : null;
  if (!match) return startOfMonth(now);
  return new Date(Number(match[1]), Number(match[2]) - 1, 1);
}

export function toMonthParam(date: Date): string {
  return toIsoDate(date).slice(0, 7);
}

export function shiftMonth(first: Date, by: number): Date {
  return startOfMonth(addMonths(first, by));
}

/** The days shown for a month: whole weeks, Monday to Sunday, covering the month. */
export function monthGridDays(first: Date): Date[] {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(first), WEEK),
    end: endOfWeek(endOfMonth(first), WEEK),
  });
}

/** The API range for a grid: from its first day's local midnight (inclusive) to the day after its last (exclusive). */
export function gridRange(days: Date[]): { from: string; to: string } {
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) throw new Error('A month grid has days.');
  return { from: first.toISOString(), to: addDays(last, 1).toISOString() };
}

/** Interviews grouped by their local calendar date (`yyyy-MM-dd`), each day in time order. */
export function groupByLocalDay(interviews: InterviewListItemDto[]): Map<string, InterviewListItemDto[]> {
  const days = new Map<string, InterviewListItemDto[]>();
  const sorted = [...interviews].sort((a, b) => a.scheduledAtUtc.localeCompare(b.scheduledAtUtc));
  for (const interview of sorted) {
    const key = toIsoDate(new Date(interview.scheduledAtUtc));
    const list = days.get(key);
    if (list) list.push(interview);
    else days.set(key, [interview]);
  }
  return days;
}

/** Monday-first weekday names, for the grid header. */
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
