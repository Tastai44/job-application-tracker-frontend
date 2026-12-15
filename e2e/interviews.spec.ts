import type { Page } from '@playwright/test';

import { accessToken, expect, signedInTest as test } from './fixtures.ts';

/**
 * Interviews and the note log end to end, against the real API. Each test signs up a fresh user and creates an
 * application applied for today through the API, so the interview form's default (tomorrow, 10 am) is valid.
 */

async function createAppliedApplication(page: Page, jobTitle: string): Promise<string> {
  const headers = { Authorization: `Bearer ${await accessToken(page)}` };
  const company = await page.request.post('/api/companies', {
    data: { name: `Globex ${jobTitle}`, website: null, industry: null, location: null, notes: null },
    headers,
  });
  expect(company.status()).toBe(201);
  const { id: companyId } = (await company.json()) as { id: string };

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  // The API compares the interview's UTC date with this; yesterday keeps every time zone valid.
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const appliedOn = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`;
  const application = await page.request.post('/api/applications', {
    data: { companyId, jobTitle, appliedOn },
    headers,
  });
  expect(application.status()).toBe(201);
  return ((await application.json()) as { id: string }).id;
}

test('schedules an interview, sees it in the schedule, and records how it went', async ({ page }) => {
  const id = await createAppliedApplication(page, 'Data Engineer');
  await page.goto(`/applications/${id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Data Engineer' })).toBeVisible();

  const interviews = page.getByRole('region', { name: 'Interviews' });
  await interviews.getByRole('button', { name: 'Schedule' }).click();
  const dialog = page.getByRole('dialog', { name: 'Schedule interview' });
  await dialog.getByLabel('Location or meeting link').fill('https://meet.example/abc');
  await dialog.getByRole('button', { name: 'Schedule interview' }).click();
  await expect(page.getByText('Interview scheduled. The application moved to Interviewing.')).toBeVisible();

  // The first interview moves the application on, and is recorded in its history.
  await expect(page.getByRole('region', { name: 'Status history' })).toContainText('Applied → Interviewing');
  await expect(interviews.getByRole('link', { name: /meet\.example\/abc/ })).toBeVisible();

  // The schedule lists it, linking back to the application.
  // (Opened by URL: on phones the sidebar is behind the menu button, which the shell tests cover.)
  await page.goto('/interviews');
  await expect(page.getByRole('heading', { level: 1, name: 'Interviews' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Data Engineer', exact: true })).toBeVisible();

  // And the calendar, in the month of tomorrow.
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}`;
  await page.goto(`/interviews?view=calendar&month=${month}`);
  await expect(
    page.getByRole('button', { name: new RegExp(`\\b${tomorrow.getDate()} .*, 1 interview$`) }),
  ).toBeVisible();

  await page.goto(`/applications/${id}`);
  await interviews.getByRole('button', { name: /^Record outcome/ }).click();
  const outcome = page.getByRole('dialog', { name: 'Record outcome' });
  await outcome.getByRole('radio', { name: /Passed/ }).check();
  await outcome.getByLabel('Feedback and notes').fill('Strong system design round.');
  await outcome.getByRole('button', { name: 'Record outcome' }).click();
  await expect(page.getByText('Interview marked passed.')).toBeVisible();

  // Once recorded, the interview is read-only.
  await expect(interviews).toContainText('Passed');
  await expect(interviews).toContainText('Strong system design round.');
  await expect(interviews.getByRole('button', { name: /^Record outcome/ })).toHaveCount(0);
  await expect(interviews.getByRole('button', { name: /^More actions/ })).toHaveCount(0);
});

test('adds, edits and deletes notes in the log', async ({ page }) => {
  const id = await createAppliedApplication(page, 'SRE');
  await page.goto(`/applications/${id}`);

  const log = page.getByRole('region', { name: 'Notes' });
  await expect(log).toContainText('No notes yet.');
  await log.getByLabel('Add a note').fill('Recruiter call went well.');
  await log.getByRole('button', { name: 'Add note' }).click();
  await expect(log.getByText('Recruiter call went well.')).toBeVisible();

  await log.getByRole('button', { name: /^Edit note from/ }).click();
  await log.getByLabel('Edit note').fill('Recruiter call went well. Next: tech screen.');
  await log.getByRole('button', { name: 'Save note' }).click();
  await expect(log.getByText('Recruiter call went well. Next: tech screen.')).toBeVisible();
  await expect(log).toContainText('edited');

  await log.getByRole('button', { name: /^Delete note from/ }).click();
  await page
    .getByRole('dialog', { name: 'Delete this note?' })
    .getByRole('button', { name: 'Delete note' })
    .click();
  await expect(log).toContainText('No notes yet.');
});
