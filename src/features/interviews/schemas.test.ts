import { describe, expect, it } from 'vitest';

import {
  canScheduleFor,
  interviewFormValues,
  interviewSchema,
  locationLink,
  toInterviewRequest,
  utcIsoDate,
} from './schemas';

const valid = {
  type: 'Technical' as const,
  scheduledAt: new Date(2026, 11, 21, 14, 30),
  location: '',
  notes: '',
};

describe('interview schema', () => {
  it('requires a date and time', () => {
    const result = interviewSchema(null).safeParse({ ...valid, scheduledAt: null });
    expect(result.error?.issues[0]?.message).toBe('Choose the date and time.');
  });

  it('rejects a half-typed date', () => {
    const result = interviewSchema(null).safeParse({ ...valid, scheduledAt: new Date(Number.NaN) });
    expect(result.error?.issues[0]?.message).toBe('Enter a valid date and time.');
  });

  it('rejects a time before the applied date, comparing the UTC date as the API does', () => {
    const at = new Date('2026-11-30T23:30:00Z');
    expect(interviewSchema('2026-12-01').safeParse({ ...valid, scheduledAt: at }).success).toBe(false);
    expect(interviewSchema('2026-11-30').safeParse({ ...valid, scheduledAt: at }).success).toBe(true);
    expect(
      interviewSchema('2026-12-01').safeParse({ ...valid, scheduledAt: at }).error?.issues[0]?.message,
    ).toBe("The interview can't be before the applied date (1 Dec 2026).");
  });

  it('limits location and notes like the API', () => {
    expect(interviewSchema(null).safeParse({ ...valid, location: 'x'.repeat(301) }).success).toBe(false);
    expect(interviewSchema(null).safeParse({ ...valid, notes: 'x'.repeat(4001) }).success).toBe(false);
    expect(interviewSchema(null).safeParse({ ...valid, location: 'x'.repeat(300) }).success).toBe(true);
  });
});

describe('toInterviewRequest', () => {
  it('sends the local time as UTC, to the minute, with blanks as null', () => {
    const scheduledAt = new Date(2026, 11, 21, 14, 30, 45, 500);
    const request = toInterviewRequest({ ...valid, scheduledAt, location: '  ', notes: ' Bring portfolio ' });

    expect(request).toEqual({
      type: 'Technical',
      scheduledAtUtc: new Date(2026, 11, 21, 14, 30).toISOString(),
      location: null,
      notes: 'Bring portfolio',
    });
    expect(request.scheduledAtUtc).toMatch(/:00\.000Z$/);
  });
});

describe('interviewFormValues', () => {
  it('defaults a new interview to a video call tomorrow at 10 am', () => {
    const values = interviewFormValues(null, new Date(2026, 11, 31, 16, 0));
    expect(values.type).toBe('Video');
    expect(values.scheduledAt).toEqual(new Date(2027, 0, 1, 10, 0));
  });

  it('starts from an existing interview', () => {
    const values = interviewFormValues({
      id: 'i1',
      type: 'Panel',
      scheduledAtUtc: '2026-12-20T23:00:00Z',
      location: 'Zoom',
      notes: null,
      outcome: 'Pending',
    });
    expect(values).toEqual({
      type: 'Panel',
      scheduledAt: new Date('2026-12-20T23:00:00Z'),
      location: 'Zoom',
      notes: '',
    });
  });
});

describe('locationLink', () => {
  it('links only full http(s) URLs', () => {
    expect(locationLink(' https://zoom.us/j/123 ')).toBe('https://zoom.us/j/123');
    expect(locationLink('http://meet.example/abc')).toBe('http://meet.example/abc');
    expect(locationLink('Zoom')).toBeNull();
    expect(locationLink('zoom.us/j/123')).toBeNull();
    expect(locationLink('javascript:alert(1)')).toBeNull();
    expect(locationLink(null)).toBeNull();
  });
});

describe('canScheduleFor', () => {
  it('allows Applied and Interviewing only', () => {
    expect(canScheduleFor('Applied')).toBe(true);
    expect(canScheduleFor('Interviewing')).toBe(true);
    expect(canScheduleFor('Wishlist')).toBe(false);
    expect(canScheduleFor('Offer')).toBe(false);
    expect(canScheduleFor('Rejected')).toBe(false);
  });
});

describe('utcIsoDate', () => {
  it('is the UTC calendar date', () => {
    expect(utcIsoDate(new Date('2026-11-30T23:30:00Z'))).toBe('2026-11-30');
  });
});
