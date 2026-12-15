import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  it("shows the backend's explanation for a not-found error", () => {
    render(
      <ErrorState
        error={{ status: 404, data: { title: 'Resource not found.', detail: 'Company 123 was not found.' } }}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Not found');
    expect(alert).toHaveTextContent('Company 123 was not found.');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('explains a network failure and retries on request', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<ErrorState error={{ status: 'FETCH_ERROR', error: 'Failed to fetch' }} onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server");
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('disables retry while a retry is in flight', () => {
    render(<ErrorState error={{ status: 500, data: null }} onRetry={vi.fn()} retrying />);
    expect(screen.getByRole('button', { name: /Try again/ })).toBeDisabled();
  });

  it('accepts a custom title', () => {
    render(<ErrorState error={{ status: 500, data: null }} title="Couldn't load applications" />);
    expect(screen.getByRole('heading', { name: "Couldn't load applications" })).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders a heading, description and action', () => {
    render(
      <EmptyState
        title="No companies yet"
        description="Add the employers you're applying to."
        action={<button type="button">Add company</button>}
        headingLevel="h3"
      />,
    );

    expect(screen.getByRole('heading', { level: 3, name: 'No companies yet' })).toBeInTheDocument();
    expect(screen.getByText("Add the employers you're applying to.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add company' })).toBeInTheDocument();
  });
});
