import { describe, expect, it } from 'vitest';

import type { InterviewListItemDto } from '@/services/api/apiTypes';
import { toIsoDate } from '@/utils/format';

import {
  gridRange,
  groupByLocalDay,
  monthGridDays,
  monthParam,
  monthStart,
  shiftMonth,
  toMonthParam,
} from './calendar';

describe('monthParam', () => {
  const codec = monthParam();

  it('accepts yyyy-MM and ignores anything else', () => {
    expect(codec.parse(['2026-12'])).toBe('2026-12');
    expect(codec.parse(['2026-13'])).toBeUndefined();
    expect(codec.parse(['2026-12-01'])).toBeUndefined();
    expect(codec.parse([])).toBeUndefined();
    expect(codec.serialize(undefined)).toEqual([]);
  });
});

describe('month helpers', () => {
  it('reads a month, falling back to the current one', () => {
    expect(monthStart('2027-02')).toEqual(new Date(2027, 1, 1));
    expect(monthStart(undefined, new Date(2026, 11, 15, 9))).toEqual(new Date(2026, 11, 1));
    expect(toMonthParam(new Date(2026, 0, 31))).toBe('2026-01');
    expect(shiftMonth(new Date(2026, 11, 1), 1)).toEqual(new Date(2027, 0, 1));
    expect(shiftMonth(new Date(2026, 0, 1), -1)).toEqual(new Date(2025, 11, 1));
  });

  it('builds whole Monday-to-Sunday weeks around the month', () => {
    // December 2026 starts on a Tuesday and ends on a Thursday.
    const days = monthGridDays(new Date(2026, 11, 1));
    expect(days).toHaveLength(35);
    expect(toIsoDate(days[0] ?? new Date(0))).toBe('2026-11-30');
    expect(toIsoDate(days.at(-1) ?? new Date(0))).toBe('2027-01-03');
    expect(days.every((d, i) => d.getDay() === (i + 1) % 7)).toBe(true);
  });

  it('queries from the first day (inclusive) to the day after the last (exclusive), local midnight in UTC', () => {
    const days = monthGridDays(new Date(2026, 11, 1));
    expect(gridRange(days)).toEqual({
      from: new Date(2026, 10, 30).toISOString(),
      to: new Date(2027, 0, 4).toISOString(),
    });
  });
});

describe('groupByLocalDay', () => {
  const item = (id: string, at: Date): InterviewListItemDto => ({
    id,
    applicationId: 'a',
    jobTitle: 'Dev',
    company: { id: 'c', name: 'Acme' },
    applicationStatus: 'Interviewing',
    type: 'Video',
    scheduledAtUtc: at.toISOString(),
    location: null,
    outcome: 'Pending',
  });

  it('groups by local date, each day in time order', () => {
    const grouped = groupByLocalDay([
      item('late', new Date(2026, 11, 21, 16)),
      item('next', new Date(2026, 11, 22, 9)),
      item('early', new Date(2026, 11, 21, 9)),
    ]);
    expect([...grouped.keys()]).toEqual(['2026-12-21', '2026-12-22']);
    expect(grouped.get('2026-12-21')?.map((i) => i.id)).toEqual(['early', 'late']);
  });
});
