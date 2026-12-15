import { z } from 'zod';

import type {
  ApplicationStatus,
  InterviewDto,
  InterviewOutcome,
  InterviewType,
  ScheduleInterviewRequest,
} from '@/services/api/apiTypes';
import { enumValues, interviewTypeLabels } from '@/utils/enumLabels';
import { formatDate } from '@/utils/format';
import { emptyToNull, isHttpUrl } from '@/utils/url';

/** Mirrors the API's Interview entity limits. */
export const INTERVIEW_LIMITS = { location: 300, notes: 4000 } as const;

export const INTERVIEW_TYPES = enumValues(interviewTypeLabels) as [InterviewType, ...InterviewType[]];

/** The outcomes a person can record; Pending is the starting state, not a choice. */
export const RECORDABLE_OUTCOMES = [
  'Passed',
  'Failed',
  'Cancelled',
] as const satisfies readonly InterviewOutcome[];
export type RecordableOutcome = (typeof RECORDABLE_OUTCOMES)[number];

const maxText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use at most ${max} characters.` });

/** The UTC calendar date of an instant, `yyyy-MM-dd`: what the API compares with the applied date. */
export function utcIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The interview form. `appliedOn` (the application's `yyyy-MM-dd` applied date, if any) mirrors the API's rule that
 * an interview can't be before it. Like the API, it compares the interview's UTC date.
 */
export function interviewSchema(appliedOn: string | null) {
  return z.object({
    type: z.enum(INTERVIEW_TYPES),
    // A half-typed date in the picker is an Invalid Date, which z.date() rejects with this message.
    scheduledAt: z
      .date({ error: 'Enter a valid date and time.' })
      .nullable()
      .refine((d) => d !== null, { error: 'Choose the date and time.', abort: true })
      .refine((d) => appliedOn === null || utcIsoDate(d) >= appliedOn, {
        error: `The interview can't be before the applied date (${formatDate(appliedOn)}).`,
      }),
    location: maxText(INTERVIEW_LIMITS.location),
    notes: maxText(INTERVIEW_LIMITS.notes),
  });
}

export type InterviewFormValues = z.input<ReturnType<typeof interviewSchema>>;

/** API validation keys that the form shows under different field names. */
export const INTERVIEW_ERROR_ALIASES = { scheduledAtUtc: 'scheduledAt' } as const satisfies Record<
  string,
  keyof InterviewFormValues
>;

/** A new interview defaults to a video call tomorrow at 10 am, local time. */
export function interviewFormValues(interview?: InterviewDto | null, now = new Date()): InterviewFormValues {
  if (interview) {
    return {
      type: interview.type,
      scheduledAt: new Date(interview.scheduledAtUtc),
      location: interview.location ?? '',
      notes: interview.notes ?? '',
    };
  }
  return {
    type: 'Video',
    scheduledAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0),
    location: '',
    notes: '',
  };
}

/** The local date and time the form collected → UTC, to the minute (the API's clash check is per minute). */
export function toInterviewRequest(values: InterviewFormValues): ScheduleInterviewRequest {
  if (!values.scheduledAt) throw new Error('A date is required (validated by the schema).');
  const at = new Date(values.scheduledAt);
  at.setSeconds(0, 0);
  return {
    type: values.type,
    scheduledAtUtc: at.toISOString(),
    location: emptyToNull(values.location),
    notes: emptyToNull(values.notes),
  };
}

/** A location is shown as a link only when it is a full http(s) URL; "Zoom" or "Level 3" stay plain text. */
export function locationLink(location: string | null | undefined): string | null {
  const trimmed = location?.trim() ?? '';
  return /^https?:\/\//i.test(trimmed) && isHttpUrl(trimmed) ? trimmed : null;
}

/** Interviews can only be scheduled while the application is Applied or Interviewing. */
export function canScheduleFor(status: ApplicationStatus): boolean {
  return status === 'Applied' || status === 'Interviewing';
}
