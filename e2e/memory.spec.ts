import { expect, test } from '@playwright/test';
import {
  createConversationViaApi,
  loginViaUi,
  registerViaApi,
  uniqueUser,
  waitForAssistantStreamOrSkipOnProviderError,
} from './test-helpers';

test('conversation memory notes persist across reloads', async ({
  page,
  request,
}) => {
  const user = uniqueUser('memory-notes');
  const noteText = `E2E memory note ${Date.now()}`;
  const editedNoteText = `${noteText} (edited)`;

  const token = await registerViaApi(request, user);
  const conv = await createConversationViaApi(
    request,
    token,
    `E2E Memory Conversation ${Date.now()}`
  );

  await loginViaUi(page, user);
  await page.goto(`/dashboard?conversation=${conv.id}`);

  const memoryButton = page.locator('button').filter({ hasText: /🧠\s*(Memory|Пам'ять)/i });
  await expect(memoryButton).toBeVisible({ timeout: 20_000 });
  await memoryButton.click();

  const memoryPanel = page.getByTestId('memory-panel');
  await expect(memoryPanel).toBeVisible();

  await page.getByPlaceholder('Нова нотатка').fill(noteText);
  await page.getByRole('button', { name: /^Додати$/ }).click();
  await expect(page.getByPlaceholder('Нова нотатка')).toHaveValue('', {
    timeout: 20_000,
  });
  await expect(
    page.getByTestId('memory-note').filter({ hasText: noteText })
  ).toBeVisible({ timeout: 20_000 });

  await page.reload();
  await expect(memoryButton).toBeVisible({ timeout: 20_000 });
  await memoryButton.click();
  await expect(memoryPanel).toBeVisible();

  const persistedNote = page
    .getByTestId('memory-note')
    .filter({ hasText: noteText });
  await expect(persistedNote).toBeVisible({ timeout: 20_000 });

  await persistedNote.getByRole('button', { name: /Редагувати/i }).click();
  await page.getByLabel('Редагувати нотатку').fill(editedNoteText);
  await page.getByRole('button', { name: /^Зберегти$/ }).click();
  await expect(page.getByLabel('Редагувати нотатку')).toBeHidden({
    timeout: 20_000,
  });
  await expect(
    page.getByTestId('memory-note').filter({ hasText: editedNoteText })
  ).toBeVisible({ timeout: 20_000 });

  await page.reload();
  await expect(memoryButton).toBeVisible({ timeout: 20_000 });
  await memoryButton.click();
  await expect(memoryPanel).toBeVisible();
  const editedNote = page
    .getByTestId('memory-note')
    .filter({ hasText: editedNoteText });
  await expect(editedNote).toBeVisible({ timeout: 20_000 });

  await editedNote.getByRole('button', { name: /Видалити/i }).click();
  await expect(editedNote).toHaveCount(0);

  await page.reload();
  await expect(memoryButton).toBeVisible({ timeout: 20_000 });
  await memoryButton.click();
  await expect(memoryPanel).toBeVisible();
  await expect(editedNote).toHaveCount(0);
  await expect(memoryPanel.getByText('Нотаток ще немає.')).toBeVisible();
});

test('conversation memory summary refreshes when LLM is available', async ({
  page,
  request,
}) => {
  const user = uniqueUser('memory-summary');

  const token = await registerViaApi(request, user);
  const conv = await createConversationViaApi(
    request,
    token,
    `E2E Memory Summary ${Date.now()}`
  );

  await loginViaUi(page, user);
  await page.goto(`/dashboard?conversation=${conv.id}`);

  const input = page.getByLabel('Введення повідомлення');
  await expect(input).toBeVisible({ timeout: 20_000 });
  await input.fill('Коротко підсумуй цю розмову для перевірки memory e2e.');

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

  const memoryButton = page.locator('button').filter({ hasText: /🧠\s*(Memory|Пам'ять)/i });
  await expect(memoryButton).toBeVisible({ timeout: 20_000 });
  await memoryButton.click();
  await expect(page.getByTestId('memory-panel')).toBeVisible();

  const refreshResponsePromise = page.waitForResponse(
    (res) =>
      res.url().includes(`/api/conversations/${conv.id}/memory/refresh-summary`) &&
      res.request().method() === 'POST',
    { timeout: 30_000 }
  );

  await page.getByRole('button', { name: /Оновити зараз/i }).click();

  const refreshResponse = await refreshResponsePromise;
  if (refreshResponse.status() >= 500) {
    test.skip(
      true,
      `LLM provider unavailable: summarize returned ${refreshResponse.status()}`
    );
  }
  expect(refreshResponse.status()).toBe(200);

  const refreshBody = (await refreshResponse.json()) as {
    success?: boolean;
    refreshed?: boolean;
  };
  if (!refreshBody.refreshed) {
    test.skip(
      true,
      'LLM provider unavailable: summarize endpoint could not generate summary'
    );
  }

  await expect(page.getByTestId('memory-summary')).not.toHaveValue(/^\s*$/, {
    timeout: 15_000,
  });
});
