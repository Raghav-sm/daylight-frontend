import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

// Start the frontend before running this suite. API and Google responses are mocked.
const appOrigin = process.env.DAYLIGHT_TEST_APP_URL ?? 'http://localhost:3000';
const apiOrigin = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';
const account = { user: { id: 'user-1', name: 'Test User', email: 'test@example.com' }, csrfToken: 'test-csrf' };
const googleSetupUrl = 'https://accounts.google.com/mock-password-setup';
let browser;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
});

after(async () => browser?.close());

async function openPage(t, state) {
  const page = await browser.newPage({ baseURL: appOrigin });
  page.setDefaultTimeout(10_000);
  t.after(() => page.close());

  await page.route(googleSetupUrl, async (route) => {
    state.passwordSetupReady = true;
    await route.fulfill({
      status: 302,
      headers: { location: `${appOrigin}/account?password=confirmed#password` },
    });
  });
  await page.route(`${apiOrigin}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': appOrigin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type, x-csrf-token',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    const answer = (json, status = 200) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });

    switch (path) {
      case '/auth/me':
        return state.signedIn ? answer(account) : answer({ detail: 'Authentication required' }, 401);
      case '/auth/login':
        if (request.postDataJSON().password !== 'current-password') {
          return answer({ detail: 'Email or password is incorrect' }, 401);
        }
        state.signedIn = true;
        return answer(account);
      case '/auth/google/status':
        return answer({
          configured: true,
          linked: state.linked,
          linkedEmail: state.linked ? account.user.email : null,
          hasPassword: state.hasPassword,
          canUnlink: state.linked && state.hasPassword,
          passwordSetupReady: state.passwordSetupReady ?? false,
        });
      case '/auth/google/password/setup':
        assert.equal(request.headers()['x-csrf-token'], account.csrfToken);
        return answer({ authorizationUrl: googleSetupUrl });
      case '/auth/password/set':
        state.setPayload = request.postDataJSON();
        state.hasPassword = true;
        state.passwordSetupReady = false;
        return route.fulfill({ status: 204, headers });
      case '/auth/password/change':
        state.changePayload = request.postDataJSON();
        return state.changePayload.currentPassword === 'current-password'
          ? answer(account)
          : answer({ detail: 'Current password is incorrect.' }, 400);
      default:
        return answer([]);
    }
  });
  return page;
}

test('Google-only user sets a password in the separate card without editing their profile', async (t) => {
  const state = { signedIn: true, linked: true, hasPassword: false };
  const page = await openPage(t, state);
  await page.goto('/account');
  const card = page.locator('#password');
  await card.getByRole('button', { name: 'Set password', exact: true }).click();
  await page.waitForURL('**/account?password=confirmed#password');
  assert.match(await card.locator('xpath=preceding-sibling::*[1]').textContent(), /Account details/);

  await card.getByLabel('New password', { exact: true }).fill('a-new-password');
  assert.equal(await card.getByLabel('Current password', { exact: true }).count(), 0);
  await card.getByLabel('Confirm new password').fill('a-different-password');
  await card.getByRole('button', { name: 'Save password' }).click();
  await card.getByRole('alert').getByText('The new passwords do not match.').waitFor();
  assert.equal(state.setPayload, undefined);

  await card.getByLabel('Confirm new password').fill('a-new-password');
  await card.getByRole('button', { name: 'Save password' }).click();
  await card.getByRole('button', { name: 'Change password', exact: true }).waitFor();
  assert.deepEqual(state.setPayload, { newPassword: 'a-new-password' });
  const unlink = page.getByRole('button', { name: 'Unlink', exact: true });
  assert.equal(await unlink.isDisabled(), true);
  await page.getByRole('button', { name: 'Make changes', exact: true }).click();
  assert.equal(await unlink.isEnabled(), true);
});

for (const linked of [false, true]) {
  test(`account ${linked ? 'with' : 'without'} Google changes an existing password`, async (t) => {
    const state = { signedIn: true, linked, hasPassword: true };
    const page = await openPage(t, state);
    await page.goto('/account');
    const card = page.locator('#password');
    const change = card.getByRole('button', { name: 'Change password', exact: true });
    await change.click();
    await card.getByLabel('Current password', { exact: true }).fill('wrong-password');
    await card.getByLabel('New password', { exact: true }).fill('a-new-password');
    await card.getByLabel('Confirm new password').fill('a-new-password');
    await change.click();
    await card.getByRole('alert').getByText('Current password is incorrect.').waitFor();
    await card.getByLabel('Current password', { exact: true }).fill('current-password');
    await change.click();
    await card.getByRole('status').getByText('Password changed.').waitFor();
    assert.deepEqual(state.changePayload, { currentPassword: 'current-password', newPassword: 'a-new-password' });
  });
}

test('log-in failure offers generic Google guidance and a collision leads to the link action', async (t) => {
  const page = await openPage(t, { signedIn: false, linked: false, hasPassword: true });
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(account.user.email);
  await page.getByLabel('Password', { exact: true }).fill('a-wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByText('If you normally sign in with Google, choose Continue with Google.').waitFor();

  await page.goto('/login?google_error=account_exists');
  await page.getByText('Sign in with your Daylight password to link Google.').waitFor();
  await page.getByLabel('Email', { exact: true }).fill(account.user.email);
  await page.getByLabel('Password', { exact: true }).fill('current-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/account?google_link=1#sign-in-methods-title');
  await page.getByText('Select Make changes below, then choose Link Google.').waitFor();
  await page.getByRole('button', { name: 'Make changes', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Link Google', exact: true }).isEnabled(), true);
});
