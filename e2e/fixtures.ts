import { expect, type Page, test as base } from '@playwright/test';

export const PASSWORD = 'Passw0rd-E2E';

export function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/**
 * Registers a fresh user through the API. `page.request` shares the browser context's cookies, so the HttpOnly
 * refresh cookie it receives signs the app in on the next page load, exactly as after a real sign-in.
 */
export async function registerViaApi(page: Page, email = uniqueEmail()) {
  const response = await page.request.post('/api/auth/register', { data: { email, password: PASSWORD } });
  expect(response.status(), await response.text()).toBe(201);
  return email;
}

/** Every test starts with a signed-in session, as a new user. `email` is that user's address. */
export const signedInTest = base.extend<{ email: string }>({
  email: [
    async ({ page }, use) => {
      await use(await registerViaApi(page));
    },
    { auto: true },
  ],
});

/** A fresh access token for calling the API directly in test setup (the app keeps its own in memory). */
export async function accessToken(page: Page): Promise<string> {
  const response = await page.request.post('/api/auth/refresh', {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  expect(response.status()).toBe(200);
  return ((await response.json()) as { accessToken: string }).accessToken;
}

export { expect };
