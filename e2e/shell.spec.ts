import { type Page } from '@playwright/test';

import { expect, signedInTest as test } from './fixtures.ts';

const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

test.describe('app shell', () => {
  test('loads the dashboard in the shell', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page).toHaveTitle('Dashboard · Job Tracker');
  });

  test('shows the API as connected on the settings page', async ({ page }) => {
    await page.goto('/settings');

    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await expect(page.getByText('API connected.')).toBeVisible();
  });

  test('dev proxy forwards /api to the backend', async ({ request }) => {
    // Unauthenticated, so the backend's own 401 problem response proves the request reached it.
    const response = await request.get('/api/auth/me');

    expect(response.status()).toBe(401);
    expect(response.headers()['content-type']).toContain('application/problem+json');
    expect(response.headers()['www-authenticate']).toBe('Bearer');
  });

  test('unknown routes show the not-found page inside the shell', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');

    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to dashboard' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });

  test('remembers the chosen theme across reloads', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Theme:/ }).click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();

    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.getByRole('button', { name: 'Theme: Dark' })).toBeVisible();
  });

  test('skip link moves focus to the main content', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Keyboard navigation is a desktop concern');
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test.describe('desktop navigation', () => {
  test.skip(({ isMobile }) => isMobile, 'Desktop layout only');

  test('navigates with the sidebar and marks the current page', async ({ page }) => {
    await page.goto('/');

    for (const name of ['Applications', 'Companies', 'Interviews', 'Profile', 'Settings', 'Dashboard']) {
      await mainNav(page).getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(mainNav(page).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    }
  });

  test('collapses the sidebar and keeps it collapsed after reload', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();

    await expect(mainNav(page).getByText('Applications')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();

    await mainNav(page).getByRole('link', { name: 'Applications' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Applications' })).toBeVisible();
  });
});

test.describe('mobile navigation', () => {
  test.skip(({ isMobile }) => !isMobile, 'Mobile layout only');

  test('opens the navigation drawer from the menu button and closes it after navigating', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(mainNav(page)).toBeHidden();

    const menu = page.getByRole('button', { name: 'Open navigation' });
    await menu.click();
    await expect(mainNav(page)).toBeVisible();

    await mainNav(page).getByRole('link', { name: 'Companies' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Companies' })).toBeVisible();
    await expect(mainNav(page)).toBeHidden();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  });
});
