import { expect, test } from '@playwright/test';
import {
  loginViaUi,
  registerViaApi,
  uniqueUser,
  waitForAssistantStreamOrSkipOnProviderError,
} from './test-helpers';

test('RAG citation shows sources after asking about uploaded txt', async ({
  page,
  request,
}) => {
  const user = uniqueUser('citation');
  const fileName = `e2e-citation-${Date.now()}.txt`;
  const keyword = `citation-keyword-${Date.now()}`;

  await registerViaApi(request, user);
  await loginViaUi(page, user);

  await page.getByRole('button', { name: /Документи|RAG/i }).click();
  await page.locator('.modal input[type=file]').setInputFiles({
    name: fileName,
    mimeType: 'text/plain',
    buffer: Buffer.from(`E2E citation check token: ${keyword}`),
  });

  const docCheckbox = page.getByRole('checkbox', { name: fileName, exact: true });
  await expect(docCheckbox).toBeVisible({ timeout: 30_000 });
  await expect(docCheckbox).toBeEnabled({ timeout: 45_000 });
  await docCheckbox.check();
  await page.getByRole('button', { name: /Готово/i }).click();

  const input = page.getByLabel('Введення повідомлення');
  await input.fill('Який токен у завантаженому документі?');

  const streamResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/api/chat/stream') &&
      response.request().method() === 'POST',
    { timeout: 45_000 }
  );

  const sendButton = page.getByRole('button', { name: /Надіслати/i });
  await expect(sendButton).toBeEnabled({ timeout: 20_000 });
  await sendButton.click();

  const response = await streamResponse;
  if (response.status() >= 500) {
    test.skip(true, `LLM provider unavailable: stream returned ${response.status()}`);
  }
  expect(response.status()).toBe(200);

  await waitForAssistantStreamOrSkipOnProviderError(page, 30_000);

  const assistantBubble = page.locator('.message-bubble.assistant').last();

  await expect(
    page.getByText(/Контекст RAG недоступний|Контекст RAG тимчасово недоступний/i)
  ).not.toBeVisible();

  await expect(assistantBubble).toContainText(keyword, { timeout: 20_000 });

  const sources = assistantBubble.locator('.message-sources');
  await expect(sources).toBeVisible({ timeout: 30_000 });
  await expect(sources).toContainText(/Джерела/i);
  await expect(sources).toContainText(fileName);
});
