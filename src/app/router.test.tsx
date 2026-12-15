import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { mockFetch, pagedResponse, renderRoutes } from '@/test/renderWithProviders';
import { LAZY_PAGE_TIMEOUT } from '@/test/timeouts';
import { MOBILE_WIDTH, setViewportWidth } from '@/test/viewport';

import { routes } from './router';

const mainNav = () => screen.getByRole('navigation', { name: 'Main' });

describe('app shell (desktop)', () => {
  it('lazy-loads the dashboard into the shell and marks its nav link current', async () => {
    renderRoutes(routes, { route: '/' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(document.title).toBe('Dashboard · Job Tracker');
  });

  it('lists every destination, with no Notes item', async () => {
    renderRoutes(routes, { route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    const names = within(mainNav())
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(names).toEqual(['Dashboard', 'Applications', 'Companies', 'Interviews', 'Profile', 'Settings']);
  });

  it('navigates between pages and updates the title', { timeout: 20_000 }, async () => {
    mockFetch().mockImplementation(() => Promise.resolve(pagedResponse()));
    const user = userEvent.setup();
    renderRoutes(routes, { route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    await user.click(within(mainNav()).getByRole('link', { name: 'Companies' }));

    // The first visit downloads the companies page and the data grid; give a cold test worker time for that.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Companies' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: 'Companies' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(mainNav()).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
    await waitFor(() => {
      expect(document.title).toBe('Companies · Job Tracker');
    });
  });

  it('collapses the sidebar to icons, keeps links named, and remembers the choice', async () => {
    const user = userEvent.setup();
    const first = renderRoutes(routes, { route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');
    expect(within(mainNav()).queryByText('Applications')).not.toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: 'Applications' })).toBeInTheDocument();
    expect(window.localStorage.getItem('jat-sidebar-collapsed')).toBe('true');

    first.unmount();
    renderRoutes(routes, { route: '/' });
    expect(await screen.findByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });

  it('offers a skip link to the main content', async () => {
    renderRoutes(routes, { route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('shows the not-found page inside the shell for unknown paths', async () => {
    renderRoutes(routes, { route: '/nope/not/here' });

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(mainNav()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/');
  });

  it('renders the working settings page', async () => {
    mockFetch().mockResolvedValue(new Response('Healthy', { status: 200 }));
    renderRoutes(routes, { route: '/settings' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(await screen.findByText('API connected.')).toBeInTheDocument();
  });
});

describe('app shell (mobile)', () => {
  it(
    'hides the sidebar behind a menu button and closes it after navigating',
    { timeout: 20_000 },
    async () => {
      setViewportWidth(MOBILE_WIDTH);
      mockFetch().mockImplementation(() => Promise.resolve(pagedResponse()));
      const user = userEvent.setup();
      renderRoutes(routes, { route: '/' });
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

      expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Collapse sidebar' })).not.toBeInTheDocument();

      const menuButton = screen.getByRole('button', { name: 'Open navigation' });
      await user.click(menuButton);
      expect(menuButton).toHaveAttribute('aria-expanded', 'true');

      await user.click(within(mainNav()).getByRole('link', { name: 'Interviews' }));

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Interviews' }, { timeout: LAZY_PAGE_TIMEOUT }),
      ).toBeInTheDocument();
      await waitFor(() => {
        expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      });
    },
  );
});
