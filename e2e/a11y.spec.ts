import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loginViaUi, registerViaApi, uniqueUser } from './test-helpers';

test('login page has no serious accessibility violations (dark theme)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('app-theme', 'dark');
    } catch {
      /* private mode */
    }
  });
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical'
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});

test('authenticated /dashboard and /settings have no serious accessibility violations', async ({
  page,
  request,
}) => {
  const user = uniqueUser('a11y');
  await registerViaApi(request, user);
  await loginViaUi(page, user);

  for (const route of ['/dashboard', '/settings']) {
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(route));
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(blocking, `${route}: ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
  }
});

test('login page has no serious accessibility violations (light theme)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('app-theme', 'light');
    } catch {
      /* private mode */
    }
  });
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical'
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});

test('authenticated /dashboard and /settings have no serious accessibility violations', async ({
  page,
  request,
}) => {
  const user = uniqueUser('a11y');
  await registerViaApi(request, user);
  await loginViaUi(page, user);

  for (const route of ['/dashboard', '/settings']) {
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(route));
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(blocking, `${route}: ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
  }
});
