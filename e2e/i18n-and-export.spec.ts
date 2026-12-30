import { expect, test } from '@playwright/test';
import {
  createConversationViaApi,
  loginViaUi,
  registerViaApi,
  uniqueUser,
  waitForAssistantStreamOrSkipOnProviderError,
} from './test-helpers';

test('i18n UK/EN switcher persists across reload and updates <html lang>', async ({
  page,
  request,
}) => {
  const user = uniqueUser('i18n');
  await registerViaApi(request, user);
  await loginViaUi(page, user);

  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await page.getByRole('button', { name: /^EN\b/ }).click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: /AI Settings/i })).toBeVisible();

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: /AI Settings/i })).toBeVisible();

  await page.getByRole('button', { name: /^UK\b/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
});

test('branch regeneration navigation and Markdown/PDF export', async ({
  page,
  request,
}) => {
  const user = uniqueUser('branch-export');
  const token = await registerViaApi(request, user);
  const conv = await createConversationViaApi(request, token, 'Branches & Export');

  await loginViaUi(page, user);
  await page.goto(`/dashboard?conversation=${conv.id}`);

  const input = page.getByLabel('Повідомлення');
  await input.fill('Привіт! Повтори слово тест.');
  await page.getByRole('button', { name: /Надіслати/i }).click();
  await waitForAssistantStreamOrSkipOnProviderError(page);

  await page.getByRole('button', { name: 'Перегенерувати відповідь' }).first().click();
  await waitForAssistantStreamOrSkipOnProviderError(page);

  await expect(page.getByText('2/2')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Попередня версія' }).first().click();
  await expect(page.getByText('1/2')).toBeVisible();

  const mdDownloadPromise = page.waitForEvent('download');
  await page.locator('#chat-export-menu').click();
  await page.locator('.dropdown-item', { hasText: /Експорт MD/i }).click();
  const mdDownload = await mdDownloadPromise;
  expect(mdDownload.suggestedFilename()).toMatch(/\.md$/i);

  const pdfDownloadPromise = page.waitForEvent('download');
  await page.locator('#chat-export-menu').click();
  await page.locator('.dropdown-item', { hasText: /Експорт PDF/i }).click();
  const pdfDownload = await pdfDownloadPromise;
  expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/i);
});
