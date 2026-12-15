import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { routes } from '@/app/router';
import type { CompanyDto } from '@/services/api/apiTypes';
import { COMPANY_ID, makeApplicationSummary, makeCompany } from '@/test/fixtures';
import {
  first,
  jsonResponse,
  mockFetch,
  pagedResponse,
  renderRoutes,
  routeFetch,
} from '@/test/renderWithProviders';
import { LAZY_PAGE_TIMEOUT } from '@/test/timeouts';
import { DESKTOP_WIDTH, MOBILE_WIDTH, setViewportWidth } from '@/test/viewport';

interface Call {
  method: string;
  url: URL;
  body: unknown;
}

/** Answers like the API, from a small in-memory list, and records every call. */
function fakeApi(companies: CompanyDto[], overrides: (call: Call) => Response | undefined = () => undefined) {
  const calls: Call[] = [];
  routeFetch(mockFetch(), async (request) => {
    const url = new URL(request.url);
    const body: unknown =
      request.method === 'GET' || request.method === 'DELETE' ? undefined : await request.json();
    const call = { method: request.method, url, body };
    calls.push(call);
    const overridden = overrides(call);
    if (overridden) return overridden;
    if (url.pathname === '/api/companies' && request.method === 'GET') {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      return pagedResponse(companies.filter((c) => c.name.toLowerCase().includes(search)));
    }
    if (url.pathname === `/api/companies/${COMPANY_ID}` && request.method === 'GET') {
      return jsonResponse(companies[0]);
    }
    if (url.pathname === '/api/applications') return pagedResponse();
    return jsonResponse({ title: 'Not found', status: 404 }, { status: 404 });
  });
  return calls;
}

const lists = (calls: Call[]) =>
  calls.filter((c) => c.method === 'GET' && c.url.pathname === '/api/companies');

afterEach(() => {
  setViewportWidth(DESKTOP_WIDTH);
});

describe('companies list', () => {
  it('lists companies with their details and links', { timeout: 20_000 }, async () => {
    setViewportWidth(MOBILE_WIDTH);
    const calls = fakeApi([makeCompany({ applicationCount: 3 })]);
    renderRoutes(routes, { route: '/companies' });

    const list = await screen.findByRole('list', { name: 'Companies' }, { timeout: LAZY_PAGE_TIMEOUT });
    const link = within(list).getByRole('link', { name: /Acme/ });
    expect(link).toHaveAttribute('href', `/companies/${COMPANY_ID}`);
    expect(link).toHaveTextContent('Fintech · Sydney');
    expect(link).toHaveTextContent('3 applications');

    const query = lists(calls)[0]?.url.searchParams;
    expect(Object.fromEntries(query ?? [])).toEqual({
      page: '1',
      pageSize: '20',
      sort: 'Name',
      descending: 'false',
    });
  });

  it('shows the companies in a sortable grid on desktop', { timeout: 20_000 }, async () => {
    fakeApi([makeCompany()]);
    renderRoutes(routes, { route: '/companies?sort=ApplicationCount&descending=true' });

    const grid = await screen.findByRole('grid', { name: 'Companies' }, { timeout: LAZY_PAGE_TIMEOUT });
    expect(within(grid).getByRole('columnheader', { name: /Applications/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('searches by name through the URL and the API', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi([makeCompany(), makeCompany({ id: 'b', name: 'Globex' })]);
    const { router } = renderRoutes(routes, { route: '/companies?page=2' });

    await user.type(
      await screen.findByRole('searchbox', { name: 'Search by name' }, { timeout: LAZY_PAGE_TIMEOUT }),
      'glob',
    );

    await waitFor(() => {
      expect(router.state.location.search).toBe('?search=glob');
    });
    await waitFor(() => {
      expect(lists(calls).at(-1)?.url.searchParams.get('search')).toBe('glob');
    });
  });

  it('tells a filtered-empty list from an empty account', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi([]);
    const { router } = renderRoutes(routes, { route: '/companies?search=zzz' });

    expect(
      await screen.findByText('No companies match', {}, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    await user.click(first(screen.getAllByRole('button', { name: 'Clear filters' })));

    expect(await screen.findByText('No companies yet')).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });
});

describe('company form', () => {
  it('validates, then creates the company with cleaned-up values', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi([], ({ method, body }) =>
      method === 'POST' ? jsonResponse(makeCompany(body as Partial<CompanyDto>), { status: 201 }) : undefined,
    );
    renderRoutes(routes, { route: '/companies' });

    await user.click(
      first(await screen.findAllByRole('button', { name: 'Add company' }, { timeout: LAZY_PAGE_TIMEOUT })),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Add company' });
    await user.click(within(dialog).getByRole('button', { name: 'Add company' }));
    expect(await within(dialog).findByText('Enter the company name.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/^Name/), '  Initech ');
    await user.type(within(dialog).getByLabelText('Website'), 'initech.com');
    await user.click(within(dialog).getByRole('button', { name: 'Add company' }));

    expect(await screen.findByText('Initech added.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      name: 'Initech',
      website: 'https://initech.com',
      industry: null,
      location: null,
      notes: null,
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows a duplicate name on the name field', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi([], ({ method }) =>
      method === 'POST'
        ? jsonResponse(
            { title: 'Conflict', status: 409, detail: 'A company named "Acme" already exists.' },
            { status: 409 },
          )
        : undefined,
    );
    renderRoutes(routes, { route: '/companies' });

    await user.click(
      first(await screen.findAllByRole('button', { name: 'Add company' }, { timeout: LAZY_PAGE_TIMEOUT })),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/^Name/), 'Acme');
    await user.click(within(dialog).getByRole('button', { name: 'Add company' }));

    const name = within(dialog).getByLabelText(/^Name/);
    await waitFor(() => {
      expect(name).toHaveAccessibleDescription('A company named "Acme" already exists.');
    });
    expect(name).toHaveFocus();
  });
});

describe('company details', () => {
  it('shows the details and the company’s applications', { timeout: 20_000 }, async () => {
    routeFetch(mockFetch(), (request) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/applications') {
        expect(url.searchParams.get('companyId')).toBe(COMPANY_ID);
        return pagedResponse([makeApplicationSummary()]);
      }
      return jsonResponse(makeCompany({ applicationCount: 1, notes: 'Great team.' }));
    });
    renderRoutes(routes, { route: `/companies/${COMPANY_ID}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    expect(screen.getByText('Great team.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /acme\.example/ })).toHaveAttribute('target', '_blank');
    const applications = screen.getByRole('region', { name: 'Applications' });
    expect(await within(applications).findByRole('link', { name: /Frontend Engineer/ })).toHaveAttribute(
      'href',
      '/applications/7c9e6679-7425-40de-944b-e07fc1f90ae7',
    );
  });

  it(
    'explains why a company with applications can’t be deleted, without calling the API',
    { timeout: 20_000 },
    async () => {
      const user = userEvent.setup();
      const calls = fakeApi([makeCompany({ applicationCount: 2 })]);
      renderRoutes(routes, { route: `/companies/${COMPANY_ID}` });

      await user.click(await screen.findByRole('button', { name: 'Delete' }, { timeout: LAZY_PAGE_TIMEOUT }));

      expect(await screen.findByRole('dialog', { name: "Acme can't be deleted yet" })).toHaveTextContent(
        '2 applications',
      );
      expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    },
  );

  it('deletes a company without applications and returns to the list', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi([makeCompany()], ({ method }) =>
      method === 'DELETE' ? new Response(null, { status: 204 }) : undefined,
    );
    const { router } = renderRoutes(routes, { route: `/companies/${COMPANY_ID}` });

    await user.click(await screen.findByRole('button', { name: 'Delete' }, { timeout: LAZY_PAGE_TIMEOUT }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete company' }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/companies');
    });
    expect(calls.find((c) => c.method === 'DELETE')?.url.pathname).toBe(`/api/companies/${COMPANY_ID}`);
    expect(await screen.findByText('Acme deleted.')).toBeInTheDocument();
  });

  it('says so when the company does not exist', { timeout: 20_000 }, async () => {
    routeFetch(mockFetch(), () => jsonResponse({ title: 'Not Found', status: 404 }, { status: 404 }));
    renderRoutes(routes, { route: `/companies/${COMPANY_ID}` });

    expect(
      await screen.findByText('Company not found', {}, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Try again/ })).not.toBeInTheDocument();
  });
});
