import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { CURRENT_TOUR_VERSION, TOUR_STORAGE_KEY } from '../frontend/src/config/tourVersion';

export const API_BASE_URL = process.env.E2E_API_URL || 'http://localhost:5000';

export const PROVIDER_ERROR_BUTTON = /Перевірити налаштування/i;

export type TestUser = {
  email: string;
  password: string;
  name: string;
};

export function uniqueUser(prefix: string): TestUser {
  return {
    email: `e2e-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`,
    password: 'TestPass1',
    name: `${prefix} E2E`,
  };
}

export async function registerViaApi(
  request: APIRequestContext,
  user: TestUser
): Promise<string> {
  const response = await request.post(`${API_BASE_URL}/api/auth/register`, {
    data: user,
  });

  expect(response, await response.text()).toBeOK();

  const login = await request.post(`${API_BASE_URL}/api/auth/login`, {
    data: { email: user.email, password: user.password },
  });
  expect(login.ok(), await login.text()).toBeTruthy();
  const body = (await login.json()) as { token?: string };
  expect(body.token).toBeTruthy();
  return body.token!;
}

export async function createConversationViaApi(
  request: APIRequestContext,
  token: string,
  title = 'E2E Conversation'
): Promise<{ id: number; title?: string }> {
  const response = await request.post(`${API_BASE_URL}/api/conversations`, {
    data: { title },
    headers: { Authorization: `Bearer ${token}` },
  });

  expect(response, await response.text()).toBeOK();
  const body = (await response.json()) as { id?: number; title?: string };
  expect(typeof body.id).toBe('number');
  return { id: body.id!, title: body.title };
}

export async function waitForAssistantStreamOrSkipOnProviderError(
  page: Page,
  timeoutMs = 30_000
): Promise<void> {
  const assistantNonEmpty = page
    .locator('.message-bubble.assistant .markdown-content')
    .filter({ hasText: /\S/ })
    .last();
  const providerErrorButton = page.getByRole('button', {
    name: PROVIDER_ERROR_BUTTON,
  });

  const outcome = await Promise.race([
    assistantNonEmpty
      .waitFor({ state: 'visible', timeout: timeoutMs })
      .then(() => 'assistant' as const),
    providerErrorButton
      .waitFor({ state: 'visible', timeout: timeoutMs })
      .then(() => 'provider_error' as const),
  ]);

  if (outcome === 'provider_error') {
    test.skip(
      true,
      'LLM provider unavailable: chat stream surfaced provider configuration/connection error'
    );
  }

  // Wait until streaming finishes (Stop button unmounts & Send button mounts after turn commits).
  await expect(
    page.getByRole('button', { name: 'Зупинити генерацію', exact: true })
  ).toBeHidden({ timeout: timeoutMs });
  await expect(
    page.getByRole('button', { name: /Надіслати/i })
  ).toBeVisible({ timeout: timeoutMs });

  if (await providerErrorButton.isVisible()) {
    test.skip(
      true,
      'LLM provider unavailable: chat stream terminated mid-stream with provider error'
    );
  }
}

export async function dismissTourIfOpen(page: Page): Promise<void> {
  try {
    const dismissBtn = page.getByRole('button', { name: /Пропустити|Закрити тур/i });
    if (await dismissBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await dismissBtn.click({ force: true }).catch(() => {});
    }
  } catch {
    // ignore
  }
}

export async function loginViaUi(
  page: Page,
  user: TestUser,
  opts?: { showTour?: boolean }
): Promise<void> {
  if (!opts?.showTour) {
    await page.addInitScript(
      ({ key, version }) => {
        try {
          localStorage.setItem(key, version);
        } catch {
          /* private mode */
        }
      },
      { key: TOUR_STORAGE_KEY, version: CURRENT_TOUR_VERSION }
    );
  } else {
    await page.addInitScript(() => {
      try {
        sessionStorage.setItem('e2e-show-tour', '1');
      } catch {
        /* private mode */
      }
    });
  }
  await page.goto('/login');
  await page.getByTestId('login-email').fill(user.email);
  await page.getByTestId('login-password').fill(user.password);
  await page.getByTestId('login-submit').click();
  try {
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
    await dismissTourIfOpen(page);
  } catch (err) {
    const alertText = await page
      .getByRole('alert')
      .textContent()
      .catch(() => null);
    throw new Error(
      `loginViaUi failed for ${user.email}; still at ${page.url()}` +
        (alertText ? `; alert: ${alertText}` : ''),
      { cause: err }
    );
  }
}
