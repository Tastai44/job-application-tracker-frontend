import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { routes } from '@/app/router';
import { makeStore } from '@/app/store';
import { sessionEnded, sessionRestoreFailed } from '@/services/auth/authSlice';
import {
  anonymousState,
  jsonResponse,
  makeTestStore,
  mockFetch,
  renderRoutes,
  pagedResponse,
  routeFetch,
  TEST_USER,
  testAuth,
} from '@/test/renderWithProviders';
import { LAZY_PAGE_TIMEOUT } from '@/test/timeouts';

const path = (request: Request) => new URL(request.url).pathname;
const signedOut = () => makeTestStore(anonymousState);

async function fillLogin(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/^Email/), email);
  await user.type(screen.getByLabelText(/^Password/), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  return user;
}

describe('route guards', () => {
  it(
    'sends a signed-out visitor to the login page, then back to the requested page after signing in',
    { timeout: 20_000 },
    async () => {
      const fetchMock = mockFetch();
      let body: unknown = null;
      routeFetch(fetchMock, async (request) => {
        if (path(request) === '/api/auth/login') {
          body = await request.json();
          return jsonResponse(testAuth());
        }
        return pagedResponse();
      });
      const { router } = renderRoutes(routes, { route: '/companies?page=2', store: signedOut() });

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Sign in' }, { timeout: LAZY_PAGE_TIMEOUT }),
      ).toBeInTheDocument();
      expect(router.state.location.search).toBe('?returnTo=%2Fcompanies%3Fpage%3D2');
      expect(document.title).toBe('Sign in · Job Tracker');

      await fillLogin('  sam@example.com ', 'Passw0rdX');

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Companies' }, { timeout: LAZY_PAGE_TIMEOUT }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname + router.state.location.search).toBe('/companies?page=2');
      expect(body).toEqual({ email: 'sam@example.com', password: 'Passw0rdX' });
    },
  );

  it('ignores a returnTo that points off-site', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () => jsonResponse(testAuth()));
    const { router } = renderRoutes(routes, {
      route: '/login?returnTo=https%3A%2F%2Fevil.example',
      store: signedOut(),
    });

    await fillLogin('sam@example.com', 'Passw0rdX');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sends a signed-in user away from the login page', async () => {
    const { router } = renderRoutes(routes, { route: '/login' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('waits for the startup session check before rendering any page', async () => {
    const store = makeStore();
    renderRoutes(routes, { route: '/companies', store });

    expect(await screen.findByText('Checking your session…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();
  });

  it('offers a retry when the session check could not reach the API', { timeout: 20_000 }, async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, (request) =>
      path(request) === '/api/auth/refresh' ? jsonResponse(testAuth()) : pagedResponse(),
    );
    const store = makeStore();
    store.dispatch(sessionRestoreFailed());
    renderRoutes(routes, { route: '/companies', store });

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server");
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Companies' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
  });

  it('explains an expired session on the login page', async () => {
    mockFetch().mockImplementation(() => Promise.resolve(pagedResponse()));
    const store = makeTestStore();
    const { router } = renderRoutes(routes, { route: '/interviews', store });
    await screen.findByRole('heading', { level: 1, name: 'Interviews' }, { timeout: LAZY_PAGE_TIMEOUT });

    act(() => {
      store.dispatch(sessionEnded({ reason: 'expired' }));
    });

    expect(await screen.findByText('Your session has expired. Please sign in again.')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?returnTo=%2Finterviews');
  });
});

describe('login page', () => {
  it('validates before sending anything', async () => {
    const fetchMock = mockFetch();
    renderRoutes(routes, { route: '/login', store: signedOut() });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the API message for wrong credentials', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () =>
      jsonResponse(
        { status: 401, title: 'Unauthorized.', detail: 'Invalid email or password.' },
        { status: 401 },
      ),
    );
    renderRoutes(routes, { route: '/login', store: signedOut() });

    await fillLogin('sam@example.com', 'Wrong-Passw0rd');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
  });

  it('says how long to wait when rate limited', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () =>
      jsonResponse(
        { status: 429, title: 'Too many requests.' },
        { status: 429, headers: { 'Retry-After': '30' } },
      ),
    );
    renderRoutes(routes, { route: '/login', store: signedOut() });

    await fillLogin('sam@example.com', 'Passw0rdX');

    expect(await screen.findByRole('alert')).toHaveTextContent('Please try again in 30 seconds.');
  });

  it('toggles password visibility', async () => {
    renderRoutes(routes, { route: '/login', store: signedOut() });
    const user = userEvent.setup();
    const password = await screen.findByLabelText(/^Password/);

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });
});

describe('register page', () => {
  async function fillRegister(email: string, password: string, confirm = password) {
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Email/), email);
    await user.type(screen.getByLabelText(/^Password/), password);
    await user.type(screen.getByLabelText(/^Confirm password/), confirm);
    await user.click(screen.getByRole('button', { name: 'Create account' }));
  }

  it('creates the account, signs in and opens the dashboard', async () => {
    const fetchMock = mockFetch();
    let body: unknown = null;
    routeFetch(fetchMock, async (request) => {
      body = await request.json();
      return jsonResponse(testAuth(), { status: 201 });
    });
    renderRoutes(routes, { route: '/register', store: signedOut() });

    await fillRegister('new@example.com', 'Passw0rdX');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(body).toEqual({ email: 'new@example.com', password: 'Passw0rdX' });
  });

  it('checks password rules and confirmation on the client', async () => {
    const fetchMock = mockFetch();
    renderRoutes(routes, { route: '/register', store: signedOut() });

    await fillRegister('new@example.com', 'weakpass', 'different');

    expect(await screen.findByText('Include an uppercase letter.')).toBeInTheDocument();
    expect(screen.getByText("Passwords don't match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('puts a duplicate-email conflict on the email field', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () =>
      jsonResponse(
        {
          status: 409,
          title: 'Conflict.',
          detail: "An account with the email 'new@example.com' already exists.",
        },
        { status: 409 },
      ),
    );
    renderRoutes(routes, { route: '/register', store: signedOut() });

    await fillRegister('new@example.com', 'Passw0rdX');

    expect(
      await screen.findByText("An account with the email 'new@example.com' already exists."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows server validation errors on their fields', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () =>
      jsonResponse(
        {
          status: 400,
          title: 'One or more validation errors occurred.',
          errors: { password: ['Too common.'] },
        },
        { status: 400 },
      ),
    );
    renderRoutes(routes, { route: '/register', store: signedOut() });

    await fillRegister('new@example.com', 'Passw0rdX');

    expect(await screen.findByText('Too common.')).toBeInTheDocument();
  });

  it('keeps returnTo when switching to the login page', async () => {
    renderRoutes(routes, { route: '/register?returnTo=%2Fprofile', store: signedOut() });

    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login?returnTo=%2Fprofile',
    );
  });
});

describe('user menu', () => {
  it('shows who is signed in, and signs out to a clean login page', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () => new Response(null, { status: 204 }));
    const store = makeTestStore();
    const { router } = renderRoutes(routes, { route: '/companies', store });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: `Account menu for ${TEST_USER.email}` }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByText(TEST_USER.email)).toBeInTheDocument();
    await user.click(within(menu).getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
    expect(store.getState().auth).toMatchObject({ status: 'anonymous', accessToken: null });
    expect(screen.queryByText('Your session has expired. Please sign in again.')).not.toBeInTheDocument();
  });

  it('stays signed in and says so when the server cannot be reached', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderRoutes(routes, { route: '/' });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /^Account menu/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByText(/^Couldn't sign out\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });
});

describe('profile page', () => {
  it('shows the account from /api/auth/me', async () => {
    const fetchMock = mockFetch();
    routeFetch(fetchMock, () => jsonResponse(TEST_USER));
    renderRoutes(routes, { route: '/profile' });

    const account = await screen.findByRole('region', { name: 'Account' });
    expect(await within(account).findByText(TEST_USER.email)).toBeInTheDocument();
    expect(within(account).getByText(TEST_USER.id)).toBeInTheDocument();
  });

  it('shows an error with a retry when the account cannot be loaded', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fetchMock.mockResolvedValue(jsonResponse(TEST_USER));
    renderRoutes(routes, { route: '/profile' });

    const account = await screen.findByRole('region', { name: 'Account' });
    await within(account).findByRole('alert');
    await userEvent.setup().click(within(account).getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(within(account).getByText(TEST_USER.email)).toBeInTheDocument();
    });
  });
});
