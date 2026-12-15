import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { routes } from '@/app/router';
import type {
  ApplicationNoteDto,
  InterviewDto,
  InterviewListItemDto,
  JobApplicationDto,
} from '@/services/api/apiTypes';
import { APPLICATION_ID, COMPANY_ID, makeApplication } from '@/test/fixtures';
import { jsonResponse, mockFetch, pagedResponse, renderRoutes, routeFetch } from '@/test/renderWithProviders';
import { LAZY_PAGE_TIMEOUT } from '@/test/timeouts';

import { gridRange, monthGridDays } from './calendar';

interface Call {
  method: string;
  url: URL;
  body: unknown;
}

const INTERVIEW: InterviewDto = {
  id: '5d1f5a52-8f0a-4a4f-9d1a-1e2b3c4d5e6f',
  type: 'Technical',
  scheduledAtUtc: '2030-12-20T23:00:00Z',
  location: 'https://zoom.us/j/123',
  notes: 'Pair programming.',
  outcome: 'Pending',
};

const LIST_ITEM: InterviewListItemDto = {
  id: INTERVIEW.id,
  applicationId: APPLICATION_ID,
  jobTitle: 'Frontend Engineer',
  company: { id: COMPANY_ID, name: 'Acme' },
  applicationStatus: 'Interviewing',
  type: 'Technical',
  scheduledAtUtc: '2027-02-10T03:00:00Z',
  location: null,
  outcome: 'Pending',
};

function fakeApi({
  application = makeApplication(),
  notes = [],
  interviews = [],
  override = () => undefined,
}: {
  application?: JobApplicationDto;
  notes?: ApplicationNoteDto[];
  interviews?: InterviewListItemDto[];
  override?: (call: Call) => Response | undefined;
} = {}) {
  const calls: Call[] = [];
  routeFetch(mockFetch(), async (request) => {
    const url = new URL(request.url);
    const body: unknown = ['GET', 'DELETE'].includes(request.method) ? undefined : await request.json();
    const call = { method: request.method, url, body };
    calls.push(call);
    const overridden = override(call);
    if (overridden) return overridden;
    const appPath = `/api/applications/${APPLICATION_ID}`;
    if (url.pathname === appPath) return jsonResponse(application);
    if (url.pathname === `${appPath}/notes` && request.method === 'GET') return jsonResponse(notes);
    if (url.pathname === `${appPath}/interviews` && request.method === 'POST')
      return jsonResponse({ ...INTERVIEW, ...(body as object) }, { status: 201 });
    if (url.pathname.startsWith(`${appPath}/interviews/`)) return jsonResponse(INTERVIEW);
    if (url.pathname === '/api/interviews') return pagedResponse(interviews);
    return jsonResponse({ title: 'Not found', status: 404 }, { status: 404 });
  });
  return calls;
}

const sent = (calls: Call[], method: string, path: string) =>
  calls.find((c) => c.method === method && c.url.pathname === path);

async function openDetails() {
  renderRoutes(routes, { route: `/applications/${APPLICATION_ID}` });
  await screen.findByRole('heading', { level: 1, name: 'Frontend Engineer' }, { timeout: LAZY_PAGE_TIMEOUT });
  return screen.getByRole('region', { name: 'Interviews' });
}

describe('interviews on the application page', () => {
  it('schedules an interview, sending the local time as UTC', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi();
    const card = await openDetails();

    await user.click(within(card).getByRole('button', { name: 'Schedule' }));
    const dialog = await screen.findByRole('dialog', { name: 'Schedule interview' });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Location or meeting link' }),
      'https://zoom.us/j/1',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Schedule interview' }));

    expect(
      await screen.findByText('Interview scheduled. The application moved to Interviewing.'),
    ).toBeInTheDocument();
    const now = new Date();
    const tomorrowAt10 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0);
    expect(sent(calls, 'POST', `/api/applications/${APPLICATION_ID}/interviews`)?.body).toEqual({
      type: 'Video',
      scheduledAtUtc: tomorrowAt10.toISOString(),
      location: 'https://zoom.us/j/1',
      notes: null,
    });
  });

  it('shows a clash with another interview on the date field', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    fakeApi({
      override: ({ method, url }) =>
        method === 'POST' && url.pathname.endsWith('/interviews')
          ? jsonResponse(
              {
                title: 'Conflict',
                status: 409,
                detail: 'Another interview is already scheduled at 2026-12-20 23:00 UTC.',
              },
              { status: 409 },
            )
          : undefined,
    });
    const card = await openDetails();

    await user.click(within(card).getByRole('button', { name: 'Schedule' }));
    const dialog = await screen.findByRole('dialog', { name: 'Schedule interview' });
    await user.click(within(dialog).getByRole('button', { name: 'Schedule interview' }));

    expect(
      await within(dialog).findByText('Another interview for this application is already at this time.'),
    ).toBeInTheDocument();
  });

  it('records an outcome, and cancels through the same dialog', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi({
      application: makeApplication({ status: 'Interviewing', interviews: [INTERVIEW] }),
    });
    const card = await openDetails();

    // The meeting link is a link, opening in a new tab.
    expect(within(card).getByRole('link', { name: /zoom\.us\/j\/123/ })).toHaveAttribute('target', '_blank');

    await user.click(within(card).getByRole('button', { name: /^Record outcome: Technical interview/ }));
    let dialog = await screen.findByRole('dialog', { name: 'Record outcome' });
    await user.click(within(dialog).getByRole('button', { name: 'Record outcome' }));
    expect(within(dialog).getByText('Choose an outcome.')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: /Passed/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Record outcome' }));
    expect(await screen.findByText('Interview marked passed.')).toBeInTheDocument();
    expect(
      sent(calls, 'POST', `/api/applications/${APPLICATION_ID}/interviews/${INTERVIEW.id}/outcome`)?.body,
    ).toEqual({ outcome: 'Passed', notes: null });

    await user.click(await within(card).findByRole('button', { name: /^More actions: Technical interview/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Cancel interview' }));
    dialog = await screen.findByRole('dialog', { name: 'Record outcome' });
    expect(within(dialog).getByRole('radio', { name: /Cancelled/ })).toBeChecked();
  });

  it('deletes an interview after confirming', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi({
      application: makeApplication({ status: 'Interviewing', interviews: [INTERVIEW] }),
      override: ({ method }) => (method === 'DELETE' ? new Response(null, { status: 204 }) : undefined),
    });
    const card = await openDetails();

    await user.click(within(card).getByRole('button', { name: /^More actions/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Delete this interview?' })).getByRole('button', {
        name: 'Delete interview',
      }),
    );

    expect(await screen.findByText('Interview deleted.')).toBeInTheDocument();
    expect(
      sent(calls, 'DELETE', `/api/applications/${APPLICATION_ID}/interviews/${INTERVIEW.id}`),
    ).toBeDefined();
  });

  it('offers no actions on a closed application', { timeout: 20_000 }, async () => {
    fakeApi({
      application: makeApplication({
        status: 'Rejected',
        isClosed: true,
        closedAtUtc: '2026-12-10T00:00:00Z',
        allowedNextStatuses: [],
        interviews: [{ ...INTERVIEW, outcome: 'Cancelled' }],
      }),
    });
    const card = await openDetails();

    expect(within(card).getByText('Cancelled')).toBeInTheDocument();
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains why a wishlist application has no interviews yet', { timeout: 20_000 }, async () => {
    fakeApi({ application: makeApplication({ status: 'Wishlist', appliedOn: null }) });
    const card = await openDetails();

    expect(within(card).queryByRole('button', { name: 'Schedule' })).not.toBeInTheDocument();
    expect(
      within(card).getByText('Move the application to Applied to schedule interviews.'),
    ).toBeInTheDocument();
  });
});

describe('note log', () => {
  const note: ApplicationNoteDto = {
    id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
    content: 'Called the recruiter.',
    createdAtUtc: '2026-12-02T01:00:00Z',
    updatedAtUtc: null,
  };

  it('adds, edits and deletes notes', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const calls = fakeApi({
      notes: [note],
      override: ({ method, url }) => {
        if (!url.pathname.includes('/notes')) return undefined;
        if (method === 'POST') return jsonResponse({ ...note, id: 'n2' }, { status: 201 });
        if (method === 'PUT') return jsonResponse(note);
        if (method === 'DELETE') return new Response(null, { status: 204 });
        return undefined;
      },
    });
    await openDetails();
    const log = screen.getByRole('region', { name: 'Notes' });
    expect(await within(log).findByText('Called the recruiter.')).toBeInTheDocument();

    await user.click(within(log).getByRole('button', { name: 'Add note' }));
    expect(within(log).getByText('Write something first.')).toBeInTheDocument();
    await user.type(within(log).getByRole('textbox', { name: 'Add a note' }), '  Sent thank-you email.  ');
    await user.click(within(log).getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText('Note added.')).toBeInTheDocument();
    expect(sent(calls, 'POST', `/api/applications/${APPLICATION_ID}/notes`)?.body).toEqual({
      content: 'Sent thank-you email.',
    });

    await user.click(within(log).getByRole('button', { name: /^Edit note from/ }));
    const editor = within(log).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'Called the recruiter again.');
    await user.click(within(log).getByRole('button', { name: 'Save note' }));
    expect(await screen.findByText('Note updated.')).toBeInTheDocument();
    expect(sent(calls, 'PUT', `/api/applications/${APPLICATION_ID}/notes/${note.id}`)?.body).toEqual({
      content: 'Called the recruiter again.',
    });

    await user.click(within(log).getByRole('button', { name: /^Delete note from/ }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Delete this note?' })).getByRole('button', {
        name: 'Delete note',
      }),
    );
    expect(await screen.findByText('Note deleted.')).toBeInTheDocument();
    expect(sent(calls, 'DELETE', `/api/applications/${APPLICATION_ID}/notes/${note.id}`)).toBeDefined();
  });
});

describe('interviews page', () => {
  const interviewQueries = (calls: Call[]) =>
    calls.filter((c) => c.url.pathname === '/api/interviews').map((c) => c.url.searchParams);

  it('lists upcoming interviews with the filters from the URL', { timeout: 20_000 }, async () => {
    const calls = fakeApi({ interviews: [{ ...LIST_ITEM, scheduledAtUtc: '2030-02-10T03:00:00Z' }] });
    renderRoutes(routes, { route: '/interviews?outcome=Passed&outcome=Pending&type=Panel' });

    expect(
      await screen.findByRole('link', { name: 'Frontend Engineer' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toHaveAttribute('href', `/applications/${APPLICATION_ID}`);
    const list = interviewQueries(calls).find((q) => q.get('outcome') !== 'Pending' || q.has('type'));
    expect(list?.getAll('outcome')).toEqual(['Pending', 'Passed']);
    expect(list?.getAll('type')).toEqual(['Panel']);
    expect(list?.has('from')).toBe(true);
    expect(list?.has('to')).toBe(false);
  });

  it('flags past interviews that need an outcome and shows them', { timeout: 20_000 }, async () => {
    const user = userEvent.setup();
    const overdue = { ...LIST_ITEM, scheduledAtUtc: '2026-01-10T03:00:00Z' };
    const calls = fakeApi({ interviews: [overdue] });
    const { router } = renderRoutes(routes, { route: '/interviews' });

    const notice = await screen.findByRole('alert', {}, { timeout: LAZY_PAGE_TIMEOUT });
    expect(notice).toHaveTextContent('1 past interview still needs an outcome.');
    await user.click(within(notice).getByRole('button', { name: 'Show them' }));

    await waitFor(() => {
      expect(router.state.location.search).toBe('?when=past&outcome=Pending');
    });
    await waitFor(() => {
      const past = interviewQueries(calls).find((q) => q.get('descending') === 'true');
      expect(past?.has('to')).toBe(true);
      expect(past?.getAll('outcome')).toEqual(['Pending']);
    });
    expect(await screen.findAllByText('Outcome needed')).not.toHaveLength(0);
  });

  it('shows a month calendar from one range query', { timeout: 20_000 }, async () => {
    const calls = fakeApi({ interviews: [LIST_ITEM] });
    renderRoutes(routes, { route: '/interviews?view=calendar&month=2027-02' });

    expect(
      await screen.findByRole('heading', { name: 'February 2027' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
    const range = gridRange(monthGridDays(new Date(2027, 1, 1)));
    await waitFor(() => {
      const query = interviewQueries(calls).find((q) => q.get('from') === range.from);
      expect(query?.get('to')).toBe(range.to);
      expect(query?.get('pageSize')).toBe('100');
    });
    const day = new Date(LIST_ITEM.scheduledAtUtc).getDate();
    expect(
      await screen.findByRole('button', { name: new RegExp(`\\b${day} February 2027, 1 interview$`) }),
    ).toBeInTheDocument();
  });

  it('says when there is nothing scheduled', { timeout: 20_000 }, async () => {
    fakeApi();
    renderRoutes(routes, { route: '/interviews' });

    expect(
      await screen.findByRole('heading', { name: 'No upcoming interviews' }, { timeout: LAZY_PAGE_TIMEOUT }),
    ).toBeInTheDocument();
  });
});
