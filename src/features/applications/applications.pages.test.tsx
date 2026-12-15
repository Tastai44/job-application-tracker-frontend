import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { routes } from '@/app/router';
import type { JobApplicationDto } from '@/services/api/apiTypes';
import {
  APPLICATION_ID,
  COMPANY_ID,
  makeApplication,
  makeApplicationSummary,
  makeCompany,
} from '@/test/fixtures';
import { jsonResponse, mockFetch, pagedResponse, renderRoutes, routeFetch } from '@/test/renderWithProviders';
import { LAZY_PAGE_TIMEOUT } from '@/test/timeouts';

interface Call {
  method: string;
  url: URL;
  body: unknown;
}

function fakeApi(
  application: JobApplicationDto,
  overrides: (call: Call) => Response | undefined = () => undefined,
) {
  const calls: Call[] = [];
  routeFetch(mockFetch(), async (request) => {
    const url = new URL(request.url);
    const body: unknown = ['GET', 'DELETE'].includes(request.method) ? undefined : await request.json();
    const call = { method: request.method, url, body };
    calls.push(call);
    const overridden = overrides(call);
    if (overridden) return overridden;
    if (url.pathname === '/api/applications' && request.method === 'GET')
      return pagedResponse([makeApplicationSummary()]);
    if (url.pathname === `/api/applications/${APPLICATION_ID}`) return jsonResponse(application);
    if (url.pathname === '/api/companies') return pagedResponse([makeCompany()]);
    if (url.pathname === `/api/companies/${COMPANY_ID}`) return jsonResponse(makeCompany());
    return jsonResponse({ title: 'Not found', status: 404 }, { status: 404 });
  });
  return calls;
}

const appListCalls = (calls: Call[]) =>
  calls.filter((c) => c.method === 'GET' && c.url.pathname === '/api/applications');

describe('applications list', () => {
  it(
    'sends the filters in the URL to the API, statuses as repeated parameters',
    { timeout: 20_000 },
    async () => {
      const calls = fakeApi(makeApplication());
      renderRoutes(routes, {
        route: `/applications?status=Interviewing&status=Applied&companyId=${COMPANY_ID}&workMode=Remote&appliedFrom=2026-01-01&openOnly=true&sort=AppliedOn`,
      });

      expect(
        await screen.findByRole('grid', { name: 'Applications' }, { timeout: LAZY_PAGE_TIMEOUT }),
      ).toBeInTheDocument();
      const query = appListCalls(calls)[0]?.url.searchParams;
      expect(query?.getAll('status')).toEqual(['Applied', 'Interviewing']);
      expect(query?.get('companyId')).toBe(COMPANY_ID);
      expect(query?.get('workMode')).toBe('Remote');
      expect(query?.get('appliedFrom')).toBe('2026-01-01');
      expect(query?.get('openOnly')).toBe('true');
      expect(query?.get('sort')).toBe('AppliedOn');
      expect(query?.get('descending')).toBe('true');
      // Secondary filters are in use, so they start expanded and counted.
      expect(screen.getByRole('button', { name: /More filters/ })).toHaveAttribute('aria-expanded', 'true');
      // The company filter shows the name of the company in the URL.
      expect(await screen.findByDisplayValue('Acme')).toBeInTheDocument();
    },
  );

  it('clears every filter at once', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi(makeApplication());
    const { router } = renderRoutes(routes, { route: '/applications?search=dev&status=Offer&page=2' });

    await user.click(
      await screen.findByRole('button', { name: 'Clear filters' }, { timeout: LAZY_PAGE_TIMEOUT }),
    );

    expect(router.state.location.search).toBe('');
  });

  it('opens from the top-bar search with the search applied', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication());
    const { router } = renderRoutes(routes, { route: '/' });

    await user.type(
      await screen.findByRole(
        'searchbox',
        { name: 'Search applications by job title or company' },
        { timeout: LAZY_PAGE_TIMEOUT },
      ),
      'react dev{Enter}',
    );

    await waitFor(() => {
      expect(router.state.location.pathname + router.state.location.search).toBe(
        '/applications?search=react%20dev',
      );
    });
    await waitFor(
      () => {
        expect(appListCalls(calls).at(-1)?.url.searchParams.get('search')).toBe('react dev');
      },
      { timeout: LAZY_PAGE_TIMEOUT },
    );
  });
});

describe('application details', () => {
  it('shows the application, its history and its interviews', { timeout: 20_000 }, async () => {
    fakeApi(
      makeApplication({
        interviews: [
          {
            id: 'i1',
            type: 'Technical',
            scheduledAtUtc: '2026-12-20T23:00:00Z',
            location: 'Zoom',
            notes: null,
            outcome: 'Pending',
          },
        ],
      }),
    );
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Frontend Engineer' },
        { timeout: LAZY_PAGE_TIMEOUT },
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Acme' })[0]).toHaveAttribute(
      'href',
      `/companies/${COMPANY_ID}`,
    );
    expect(screen.getByText('Referred by Sam.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Status history' })).getByText('Added as Applied'),
    ).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Interviews' })).getByText(/Zoom/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      `/applications/${APPLICATION_ID}/edit`,
    );
  });

  it('changes the status to one the API allows, with a note', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication(), ({ method }) =>
      method === 'POST'
        ? jsonResponse(makeApplication({ status: 'Interviewing', allowedNextStatuses: [] }))
        : undefined,
    );
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    await user.click(
      await screen.findByRole('button', { name: 'Change status' }, { timeout: LAZY_PAGE_TIMEOUT }),
    );
    const options = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(options).toEqual([
      'Interviewing',
      'RejectedCloses the application',
      'WithdrawnCloses the application',
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Interviewing' }));

    const dialog = await screen.findByRole('dialog', { name: 'Move to Interviewing' });
    await user.type(within(dialog).getByLabelText('Note (optional)'), 'Phone screen booked');
    await user.click(within(dialog).getByRole('button', { name: 'Move to Interviewing' }));

    expect(await screen.findByText('Status changed to Interviewing.')).toBeInTheDocument();
    const call = calls.find((c) => c.method === 'POST');
    expect(call?.url.pathname).toBe(`/api/applications/${APPLICATION_ID}/status`);
    expect(call?.body).toEqual({ status: 'Interviewing', note: 'Phone screen booked', appliedOn: null });
  });

  it('warns before a status that closes the application', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi(makeApplication());
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    await user.click(
      await screen.findByRole('button', { name: 'Change status' }, { timeout: LAZY_PAGE_TIMEOUT }),
    );
    await user.click(screen.getByRole('menuitem', { name: /Withdrawn/ }));

    expect(await screen.findByRole('dialog', { name: 'Move to Withdrawn' })).toHaveTextContent(
      'This closes the application',
    );
  });

  it('shows the API’s reason when a status change is refused', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi(makeApplication(), ({ method }) =>
      method === 'POST'
        ? jsonResponse(
            { title: 'Conflict', status: 409, detail: 'Cannot move from Rejected to Interviewing.' },
            { status: 409 },
          )
        : undefined,
    );
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    await user.click(
      await screen.findByRole('button', { name: 'Change status' }, { timeout: LAZY_PAGE_TIMEOUT }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Interviewing' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Move to Interviewing' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Cannot move from Rejected to Interviewing.',
    );
  });

  it('edits the description, even on a closed application', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const closed = makeApplication({
      status: 'Rejected',
      isClosed: true,
      allowedNextStatuses: [],
      closedAtUtc: '2026-12-05T00:00:00Z',
    });
    const calls = fakeApi(closed, ({ method }) =>
      method === 'PUT' ? jsonResponse({ ...closed, notes: 'Ask for feedback.' }) : undefined,
    );
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    await screen.findByRole(
      'heading',
      { level: 1, name: 'Frontend Engineer' },
      { timeout: LAZY_PAGE_TIMEOUT },
    );
    // Closed: no status change or edit, but the description stays editable.
    expect(screen.queryByRole('button', { name: 'Change status' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit description' }));
    const notes = screen.getByRole('textbox', { name: 'Description' });
    await user.clear(notes);
    await user.type(notes, 'Ask for feedback.');
    await user.click(screen.getByRole('button', { name: 'Save description' }));

    expect(await screen.findByText('Description saved.')).toBeInTheDocument();
    const call = calls.find((c) => c.method === 'PUT');
    expect(call?.url.pathname).toBe(`/api/applications/${APPLICATION_ID}/notes`);
    expect(call?.body).toEqual({ notes: 'Ask for feedback.' });
  });

  it('deletes the application after confirming', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication(), ({ method }) =>
      method === 'DELETE' ? new Response(null, { status: 204 }) : undefined,
    );
    const { router } = renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });

    await user.click(await screen.findByRole('button', { name: 'Delete' }, { timeout: LAZY_PAGE_TIMEOUT }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete application' }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/applications');
    });
    expect(calls.some((c) => c.method === 'DELETE')).toBe(true);
  });
});

describe('application form', () => {
  it('creates an application for the company in the link', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication(), ({ method }) =>
      method === 'POST' ? jsonResponse(makeApplication(), { status: 201 }) : undefined,
    );
    const { router } = renderRoutes(routes, { route: `/applications/new?companyId=${COMPANY_ID}` });

    const title = await screen.findByLabelText(/^Job title/, {}, { timeout: LAZY_PAGE_TIMEOUT });
    expect(screen.getByRole('combobox', { name: /^Company/ })).toHaveValue('Acme');
    await user.type(title, 'Frontend Engineer');
    await user.type(screen.getByLabelText('Minimum'), '120000');
    await user.click(screen.getByRole('button', { name: 'Add application' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/applications/${APPLICATION_ID}`);
    });
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      companyId: COMPANY_ID,
      jobTitle: 'Frontend Engineer',
      jobUrl: null,
      location: null,
      workMode: 'Unspecified',
      employmentType: 'Unspecified',
      salary: { min: 120000, max: null, currency: 'AUD' },
      notes: null,
      appliedOn: null,
    });
  });

  it('searches companies on the server and offers to add a new one inline', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication(), ({ method, url }) => {
      if (url.pathname === '/api/companies' && method === 'GET')
        return pagedResponse(url.searchParams.get('search') === 'glo' ? [] : [makeCompany()]);
      if (url.pathname === '/api/companies' && method === 'POST')
        return jsonResponse(makeCompany({ id: '9b2c1e6a-1111-4222-8333-944455556666', name: 'Globex' }), {
          status: 201,
        });
      return undefined;
    });
    renderRoutes(routes, { route: '/applications/new' });

    const picker = await screen.findByRole('combobox', { name: /^Company/ }, { timeout: LAZY_PAGE_TIMEOUT });
    await user.click(picker);
    // Every option the API returns is shown as is: the API already matched them.
    expect(await screen.findByRole('option', { name: 'Acme' })).toBeInTheDocument();

    await user.type(picker, 'glo');
    // The search goes to the API once typing pauses.
    await waitFor(() => {
      expect(
        calls.some((c) => c.url.pathname === '/api/companies' && c.url.searchParams.get('search') === 'glo'),
      ).toBe(true);
    });
    await user.click(await screen.findByRole('option', { name: /Add “glo” as a new company/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Add company' });
    expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('glo');
    await user.click(within(dialog).getByRole('button', { name: 'Add company' }));

    await waitFor(() => {
      expect(picker).toHaveValue('Globex');
    });
  });

  it('puts server validation errors on the matching fields', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi(makeApplication(), ({ method }) =>
      method === 'POST'
        ? jsonResponse(
            {
              title: 'Validation failed',
              status: 400,
              errors: { 'Salary.Min': ['Too precise.'], CompanyId: ['Unknown company.'] },
            },
            { status: 400 },
          )
        : undefined,
    );
    renderRoutes(routes, { route: `/applications/new?companyId=${COMPANY_ID}` });

    await user.type(await screen.findByLabelText(/^Job title/, {}, { timeout: LAZY_PAGE_TIMEOUT }), 'Dev');
    await user.click(screen.getByRole('button', { name: 'Add application' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Minimum')).toHaveAccessibleDescription('Too precise.');
    });
    expect(screen.getByRole('combobox', { name: /^Company/ })).toHaveAccessibleDescription(
      'Unknown company.',
    );
  });

  it('edits an open application and returns to it', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi(makeApplication(), ({ method }) =>
      method === 'PUT' ? jsonResponse(makeApplication({ jobTitle: 'Senior Frontend Engineer' })) : undefined,
    );
    const { router } = renderRoutes(routes, { route: `/applications/${APPLICATION_ID}/edit` });

    const title = await screen.findByLabelText(/^Job title/, {}, { timeout: LAZY_PAGE_TIMEOUT });
    expect(title).toHaveValue('Frontend Engineer');
    // The applied date belongs to the status workflow, so editing doesn't offer it.
    expect(screen.queryByLabelText('Applied on')).not.toBeInTheDocument();
    await user.clear(title);
    await user.type(title, 'Senior Frontend Engineer');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/applications/${APPLICATION_ID}`);
    });
    const put = calls.find((c) => c.method === 'PUT');
    expect(put?.url.pathname).toBe(`/api/applications/${APPLICATION_ID}`);
    expect(put?.body).toMatchObject({
      jobTitle: 'Senior Frontend Engineer',
      salary: { min: 120000, max: 140000, currency: 'AUD' },
    });
    expect(put?.body).not.toHaveProperty('appliedOn');
  });

  it('explains that a closed application can no longer be edited', { timeout: 20_000 }, async () => {
    fakeApi(makeApplication({ status: 'Withdrawn', isClosed: true, allowedNextStatuses: [] }));
    renderRoutes(routes, { route: `/applications/${APPLICATION_ID}/edit` });

    expect(
      await screen.findByText(/This application is closed/, {}, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });
});
