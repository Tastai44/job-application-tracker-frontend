import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ApplicationStatus, InterviewOutcome } from '@/services/api/apiTypes';
import { applicationStatusLabels, enumValues, interviewOutcomeLabels } from '@/utils/enumLabels';

import { ApplicationStatusChip, InterviewOutcomeChip } from './StatusChip';

describe('ApplicationStatusChip', () => {
  it.each(enumValues(applicationStatusLabels))('labels the %s status', (status) => {
    render(<ApplicationStatusChip status={status} />);
    expect(screen.getByText(applicationStatusLabels[status])).toBeInTheDocument();
  });

  it.each([
    ['Wishlist', 'neutral'],
    ['Applied', 'blue'],
    ['Interviewing', 'indigo'],
    ['Offer', 'teal'],
    ['Accepted', 'green'],
    ['Rejected', 'red'],
    ['Withdrawn', 'neutral'],
  ] as [ApplicationStatus, string][])('gives %s the %s tone', (status, tone) => {
    const { container } = render(<ApplicationStatusChip status={status} />);
    expect(container.querySelector(`[data-tone="${tone}"]`)).not.toBeNull();
  });

  it('keeps the colour dot out of the accessibility tree', () => {
    const { container } = render(<ApplicationStatusChip status="Applied" />);
    expect(container.querySelector('.tone-dot')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('InterviewOutcomeChip', () => {
  it.each([
    ['Pending', 'blue'],
    ['Passed', 'green'],
    ['Failed', 'red'],
    ['Cancelled', 'neutral'],
  ] as [InterviewOutcome, string][])('labels %s with the %s tone', (outcome, tone) => {
    const { container } = render(<InterviewOutcomeChip outcome={outcome} />);
    expect(screen.getByText(interviewOutcomeLabels[outcome])).toBeInTheDocument();
    expect(container.querySelector(`[data-tone="${tone}"]`)).not.toBeNull();
  });
});
