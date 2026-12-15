import { accessToken, expect, signedInTest as test } from './fixtures.ts';

/**
 * Companies and applications end to end, against the real API: each test signs up a fresh user, so the data
 * starts empty and tests don't affect each other.
 */

test('adds, edits and deletes a company', async ({ page }) => {
  await page.goto('/companies');
  await expect(page.getByText('No companies yet')).toBeVisible();

  await page.getByRole('button', { name: 'Add company' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add company' });
  await dialog.getByLabel(/^Name/).fill('Initech');
  await dialog.getByLabel('Website').fill('initech.example');
  await dialog.getByLabel('Industry').fill('Software');
  await dialog.getByRole('button', { name: 'Add company' }).click();
  await expect(page.getByText('Initech added.')).toBeVisible();
  await expect(dialog).toBeHidden();

  // A second company with the same name is refused by the API, shown on the name field.
  await page.getByRole('button', { name: 'Add company' }).first().click();
  await dialog.getByLabel(/^Name/).fill('initech');
  await dialog.getByRole('button', { name: 'Add company' }).click();
  await expect(dialog.getByLabel(/^Name/)).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('link', { name: 'Initech' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Initech' })).toBeVisible();
  await expect(page.getByRole('link', { name: /https:\/\/initech\.example/ })).toBeVisible();

  await page.getByRole('button', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit company' });
  await edit.getByLabel('Location').fill('Austin');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Software · Austin')).toBeVisible();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete company' }).click();
  await expect(page).toHaveURL(/\/companies$/);
  await expect(page.getByText('No companies yet')).toBeVisible();
});

test('tracks an application from creation through a status change to deletion', async ({ page }) => {
  await page.goto('/applications');
  await expect(page.getByText('No applications yet')).toBeVisible();
  await page.getByRole('link', { name: 'Add application' }).first().click();
  // Wait for the form: until the list page unmounts, its company filter is also a combobox named "Company".
  await expect(page.getByRole('heading', { level: 1, name: 'New application' })).toBeVisible();

  // Add the company inline from the company picker.
  const company = page.getByRole('combobox', { name: /^Company/ });
  await company.fill('Globex');
  await page.getByRole('option', { name: /Add “Globex” as a new company/ }).click();
  await page
    .getByRole('dialog', { name: 'Add company' })
    .getByRole('button', { name: 'Add company' })
    .click();
  await expect(company).toHaveValue('Globex');

  await page.getByLabel(/^Job title/).fill('Platform Engineer');
  await page.getByLabel('Minimum').fill('150000');
  await page.getByLabel('Maximum').fill('140000');
  await page.getByRole('button', { name: 'Add application' }).click();
  await expect(page.getByText('Must be at least the minimum.')).toBeVisible();
  await page.getByLabel('Maximum').fill('170000');
  await page.getByRole('button', { name: 'Add application' }).click();

  // Created without an applied date, so it starts on the wishlist.
  await expect(page.getByRole('heading', { level: 1, name: 'Platform Engineer' })).toBeVisible();
  await expect(page.getByText('Application added.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Status history' })).toContainText('Added as Wishlist');

  await page.getByRole('button', { name: 'Change status' }).click();
  await page.getByRole('menuitem', { name: 'Applied' }).click();
  const statusDialog = page.getByRole('dialog', { name: 'Move to Applied' });
  await statusDialog.getByLabel('Note (optional)').fill('Sent via referral');
  await statusDialog.getByRole('button', { name: 'Move to Applied' }).click();

  const history = page.getByRole('region', { name: 'Status history' });
  await expect(history).toContainText('Wishlist → Applied');
  await expect(history).toContainText('Sent via referral');

  await page.getByRole('button', { name: 'Add description' }).click();
  await page.getByRole('textbox', { name: 'Description' }).fill('Hiring manager: Alex');
  await page.getByRole('button', { name: 'Save description' }).click();
  await expect(page.getByRole('region', { name: 'Description' })).toContainText('Hiring manager: Alex');

  // The list shows it, and the status filter lives in the URL.
  await page.getByRole('link', { name: 'Applications' }).first().click();
  await expect(page.getByRole('link', { name: 'Platform Engineer' })).toBeVisible();
  await page.goto('/applications?status=Offer');
  await expect(page.getByText('No applications match')).toBeVisible();
  await page.goto('/applications?status=Applied');
  await page.getByRole('link', { name: 'Platform Engineer' }).click();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete application' }).click();
  await expect(page).toHaveURL(/\/applications$/);
  await expect(page.getByText('No applications yet')).toBeVisible();
});

test('closing an application makes it read-only except for its description and notes', async ({ page }) => {
  const created = await page.request.post('/api/companies', {
    data: { name: 'Umbrella', website: null, industry: null, location: null, notes: null },
    headers: { Authorization: `Bearer ${await accessToken(page)}` },
  });
  expect(created.status()).toBe(201);
  const { id: companyId } = (await created.json()) as { id: string };

  await page.goto(`/applications/new?companyId=${companyId}`);
  await expect(page.getByRole('combobox', { name: /^Company/ })).toHaveValue('Umbrella');
  await page.getByLabel(/^Job title/).fill('QA Lead');
  await page.getByRole('button', { name: 'Add application' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'QA Lead' })).toBeVisible();

  await page.getByRole('button', { name: 'Change status' }).click();
  await page.getByRole('menuitem', { name: /Withdrawn/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Move to Withdrawn' });
  await expect(dialog).toContainText('This closes the application');
  await dialog.getByRole('button', { name: 'Move to Withdrawn' }).click();

  await expect(page.getByText(/^Closed /)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change status' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add description' })).toBeVisible();

  // The edit URL itself explains instead of offering a form the API would refuse.
  await page.goto(page.url() + '/edit');
  await expect(page.getByText(/This application is closed/)).toBeVisible();
});

/** A fresh access token for direct API setup calls (the app keeps its own in memory). */
