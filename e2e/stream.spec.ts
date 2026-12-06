import { test, expect } from '@playwright/test';
import {
  loginViaUi,
  registerViaApi,
  uniqueUser,
  waitForAssistantStreamOrSkipOnProviderError,
} from './test-helpers';

test('stream happy path shows assistant text and SSE stream', async ({
  page,
  request,
}) => {
  const user = uniqueUser('stream');

  await registerViaApi(request, user);
  await loginViaUi(page, user);

  const input = page.getByLabel('Введення повідомлення');
  await expect(input).toBeVisible();

  const streamResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/api/chat/stream') &&
      response.request().method() === 'POST',
    { timeout: 30_000 }
  );

  await input.fill('E2E stream probe');
  const sendButton = page.getByRole('button', { name: /Надіслати/i });
  await expect(sendButton).toBeEnabled({ timeout: 20_000 });
  await sendButton.click();

  const response = await streamResponse;
  if (response.status() >= 500) {
    test.skip(true, `LLM provider unavailable: stream returned ${response.status()}`);
  }
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type'] || '').toMatch(/text\/event-stream/i);

  await waitForAssistantStreamOrSkipOnProviderError(page, 30_000);

  const assistantText = page
    .locator('.message-bubble.assistant .markdown-content')
    .last();
  await expect(assistantText).toBeVisible({ timeout: 30_000 });
  await expect(assistantText).not.toHaveText(/^\s*$/);
});
