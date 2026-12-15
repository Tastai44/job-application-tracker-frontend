import type {
  ApplicationStatus,
  EmploymentType,
  InterviewOutcome,
  InterviewType,
  WorkMode,
} from '@/services/api/apiTypes';
import type { Tone } from '@/theme/tones';

/*
 * Display labels for the backend's string enums. Each map is a complete Record over the generated enum type, so
 * if the backend adds a value, regenerating the API types turns the missing label into a compile error.
 */

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  Wishlist: 'Wishlist',
  Applied: 'Applied',
  Interviewing: 'Interviewing',
  Offer: 'Offer',
  Accepted: 'Accepted',
  Declined: 'Declined',
  Rejected: 'Rejected',
  Withdrawn: 'Withdrawn',
};

export const applicationStatusTones: Record<ApplicationStatus, Tone> = {
  Wishlist: 'neutral',
  Applied: 'blue',
  Interviewing: 'indigo',
  Offer: 'teal',
  Accepted: 'green',
  Declined: 'neutral',
  Rejected: 'red',
  Withdrawn: 'neutral',
};

export const employmentTypeLabels: Record<EmploymentType, string> = {
  Unspecified: 'Not specified',
  FullTime: 'Full-time',
  PartTime: 'Part-time',
  Contract: 'Contract',
  Casual: 'Casual',
  Internship: 'Internship',
  Graduate: 'Graduate',
};

export const workModeLabels: Record<WorkMode, string> = {
  Unspecified: 'Not specified',
  OnSite: 'On-site',
  Hybrid: 'Hybrid',
  Remote: 'Remote',
};

export const interviewTypeLabels: Record<InterviewType, string> = {
  PhoneScreen: 'Phone screen',
  Video: 'Video call',
  OnSite: 'On-site',
  Technical: 'Technical',
  Behavioural: 'Behavioural',
  Panel: 'Panel',
  Final: 'Final',
};

export const interviewOutcomeLabels: Record<InterviewOutcome, string> = {
  Pending: 'Pending',
  Passed: 'Passed',
  Failed: 'Failed',
  Cancelled: 'Cancelled',
};

export const interviewOutcomeTones: Record<InterviewOutcome, Tone> = {
  Pending: 'blue',
  Passed: 'green',
  Failed: 'red',
  Cancelled: 'neutral',
};

/** The keys of a label map, in declaration order (workflow order for statuses), for selects and filters. */
export function enumValues<T extends string>(labels: Record<T, string>): T[] {
  return Object.keys(labels) as T[];
}
