import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { jsonResponse, mockFetch, renderWithProviders, requestedUrl } from '@/test/renderWithProviders';

import { ApiStatus } from './ApiStatus';

describe('ApiStatus', () => {
  it('shows a loading state, then "connected" when the readiness check passes', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(new Response('Healthy', { status: 200 }));

    renderWithProviders(<ApiStatus />);

    expect(screen.getByText('Checking API connection…')).toBeInTheDocument();
    expect(await screen.findByText('API connected.')).toBeInTheDocument();
    expect(requestedUrl(fetchMock).pathname).toBe('/health/ready');
  });

  it('reports an unavailable backend and recovers on retry', async () => {
    const fetchMock = mockFetch();
    fetchMock
      .mockResolvedValueOnce(new Response('Unhealthy', { status: 503 }))
      .mockResolvedValueOnce(new Response('Healthy', { status: 200 }));
    const user = userEvent.setup();

    renderWithProviders(<ApiStatus />);

    expect(await screen.findByText(/Service unavailable/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('API connected.')).toBeInTheDocument();
  });

  it('explains a network failure', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    renderWithProviders(<ApiStatus />);

    expect(await screen.findByText(/Check your connection, or that the API is running/)).toBeInTheDocument();
  });

  it('shows the dev proxy message when the backend is down', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(
      jsonResponse(
        { title: 'Bad Gateway', status: 502, detail: 'The API is not reachable.' },
        { status: 502 },
      ),
    );

    renderWithProviders(<ApiStatus />);

    expect(await screen.findByText(/Service unavailable/)).toBeInTheDocument();
  });
});
