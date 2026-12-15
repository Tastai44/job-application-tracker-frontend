import { render, screen } from '@testing-library/react';
import { BriefcaseBusiness } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { StatCard } from './StatCard';

describe('StatCard', () => {
  it('shows a labelled, locale-formatted value with its helper text', () => {
    render(
      <StatCard label="Total applications" value={1234} icon={BriefcaseBusiness} helper="12 this week" />,
    );

    const card = screen.getByRole('region', { name: 'Total applications' });
    expect(card).toHaveTextContent('1,234');
    expect(card).toHaveTextContent('12 this week');
  });

  it('shows a dash when there is no value', () => {
    render(<StatCard label="Offer rate" value={null} />);
    expect(screen.getByRole('region', { name: 'Offer rate' })).toHaveTextContent('–');
  });

  it('marks itself busy and hides the value while loading', () => {
    render(<StatCard label="Interviews" value={5} helper="2 upcoming" loading />);

    const card = screen.getByRole('region', { name: 'Interviews' });
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(card).not.toHaveTextContent('5');
    expect(card).not.toHaveTextContent('2 upcoming');
  });
});
