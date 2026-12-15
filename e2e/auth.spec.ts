import { expect, test } from '@playwright/test';

import { PASSWORD, registerViaApi, signedInTest, uniqueEmail } from './fixtures.ts';

const heading = (name: string) => ({ level: 1, name }) as const;

test.describe('authentication', () => {
  test('signed-out visitors are sent to sign in, then back to the page they asked for', async ({
    page,
    browser,
  }) => {
    // Create the account in a separate context, so this page starts signed out.
    const setup = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const email = await registerViaApi(await setup.newPage());
    await setup.close();

    await page.goto('/companies');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fcompanies$/);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/^Password/).fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', heading('Companies'))).toBeVisible();
    await expect(page).toHaveURL(/\/companies$/);
  });

  test('register, stay signed in across reloads, then sign out for good', async ({ page }) => {
    const email = uniqueEmail();
    await page.goto('/register');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/^Password/).fill(PASSWORD);
    await page.getByLabel('Confirm password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', heading('Dashboard'))).toBeVisible();

    // Only the refresh cookie survives a reload; it restores the session.
    await page.reload();
    await expect(page.getByRole('heading', heading('Dashboard'))).toBeVisible();

    await page.getByRole('button', { name: `Account menu for ${email}` }).click();
    await page.getByRole('menuitem', { name: 'Profile' }).click();
    await expect(page.getByRole('region', { name: 'Account' }).getByText(email)).toBeVisible();

    await page.getByRole('button', { name: `Account menu for ${email}` }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', heading('Sign in'))).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', heading('Sign in'))).toBeVisible();
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fprofile$/);
  });

  test('wrong credentials show an error and stay on the sign-in page', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(uniqueEmail());
    await page.getByLabel(/^Password/).fill('Wrong-Passw0rd');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('alert')).toHaveText('Invalid email or password.');
    await expect(page.getByRole('heading', heading('Sign in'))).toBeVisible();
  });

  test('registering an existing email is reported on the email field', async ({ page }) => {
    const email = await registerViaApi(page);
    await page.context().clearCookies();

    await page.goto('/register');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/^Password/).fill(PASSWORD);
    await page.getByLabel('Confirm password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText(/already exists/)).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('the access token is never put in browser storage, and the refresh cookie is HttpOnly', async ({
    page,
  }) => {
    await registerViaApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', heading('Dashboard'))).toBeVisible();

    const storage = await page.evaluate(() =>
      [localStorage, sessionStorage].flatMap((store) => Object.values(store) as string[]).join('\n'),
    );
    expect(storage).not.toMatch(/eyJ/); // no JWT
    expect(await page.evaluate(() => document.cookie)).not.toContain('jobtracker_refresh');
    const cookie = (await page.context().cookies()).find((c) => c.name === 'jobtracker_refresh');
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/api/auth' });
  });
});

signedInTest.describe('tabs', () => {
  signedInTest(
    'a new tab shares the session, and signing out in one tab signs out the other',
    async ({ page, context, email }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', heading('Dashboard'))).toBeVisible();
      const second = await context.newPage();
      await second.goto('/settings');
      await expect(second.getByRole('heading', heading('Settings'))).toBeVisible();

      await page.getByRole('button', { name: `Account menu for ${email}` }).click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();

      await expect(page.getByRole('heading', heading('Sign in'))).toBeVisible();
      await expect(second.getByRole('heading', heading('Sign in'))).toBeVisible();
    },
  );
});
