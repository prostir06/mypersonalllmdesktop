import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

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
