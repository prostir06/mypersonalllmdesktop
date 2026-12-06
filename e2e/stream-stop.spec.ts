import { test, expect } from '@playwright/test';
import {
  PROVIDER_ERROR_BUTTON,
  loginViaUi,
  registerViaApi,
  uniqueUser,
} from './test-helpers';

test('stream stop re-enables composer after abort', async ({ page, request }) => {
  const user = uniqueUser('stop');

  // Hold SSE "type":"done" frames until Stop aborts the request (or fallback timeout)
  // so fast mock/local LLM responses never unmount the Stop button before clicking it;
  // pass init/token/error frames immediately.
  await page.addInitScript(() => {
    const origFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const res = await origFetch(input, init);
      if (!url.includes('/api/chat/stream') || !res.ok || !res.body) {
        return res;
      }

      const signal =
        init?.signal ?? (input instanceof Request ? input.signal : undefined);
      const decoder = new TextDecoder('utf-8');
      const encoder = new TextEncoder();
      let carry = '';
      const delayedDoneLines: string[] = [];
      let holdTimer: ReturnType<typeof setTimeout> | undefined;
      let releaseHold: (() => void) | undefined;

      const onAbort = () => {
        if (holdTimer !== undefined) {
          clearTimeout(holdTimer);
          holdTimer = undefined;
        }
        releaseHold?.();
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      const forwardLines = (
        text: string,
        controller: TransformStreamDefaultController<Uint8Array>
      ) => {
        const combined = `${carry}${text}`;
        const lines = combined.split('\n');
        carry = lines.pop() ?? '';
        for (const line of lines) {
          if (/"type"\s*:\s*"done"/.test(line) || /\[DONE\]/.test(line)) {
            delayedDoneLines.push(`${line}\n`);
          } else {
            controller.enqueue(encoder.encode(`${line}\n`));
          }
        }
      };

      const transformed = res.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            if (signal?.aborted) {
              controller.error(new DOMException('Aborted', 'AbortError'));
              return;
            }
            forwardLines(decoder.decode(chunk, { stream: true }), controller);
          },
          async flush(controller) {
            const tail = decoder.decode();
            if (tail || carry) {
              forwardLines(`${tail}\n`, controller);
            }
            if (delayedDoneLines.length > 0 && !signal?.aborted) {
              await new Promise<void>((resolve) => {
                releaseHold = resolve;
                holdTimer = setTimeout(() => {
                  holdTimer = undefined;
                  resolve();
                }, 15_000);
              });
            }
            signal?.removeEventListener('abort', onAbort);
            if (signal?.aborted) {
              controller.error(new DOMException('Aborted', 'AbortError'));
              return;
            }
            for (const doneLine of delayedDoneLines) {
              controller.enqueue(encoder.encode(doneLine));
            }
          },
        })
      );

      return new Response(transformed, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      });
    };
  });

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

  await input.fill(
    'E2E stop probe — please stream a long answer with 20 numbered sections'
  );
  const sendButton = page.getByRole('button', { name: /Надіслати/i });
  await expect(sendButton).toBeEnabled({ timeout: 20_000 });
  await sendButton.click();

  const response = await streamResponse;
  if (response.status() >= 500) {
    test.skip(true, `LLM provider unavailable: stream returned ${response.status()}`);
  }
  expect(response.status()).toBe(200);

  const stop = page.getByRole('button', { name: 'Зупинити генерацію', exact: true });
  const providerErrorButton = page.getByRole('button', {
    name: PROVIDER_ERROR_BUTTON,
  });
  const streamedTokens = page
    .locator('.message-bubble.assistant .markdown-content')
    .filter({ hasText: /\S/ })
    .first();

  const streamOutcome = await Promise.race([
    streamedTokens
      .waitFor({ state: 'visible', timeout: 25_000 })
      .then(() => 'streaming' as const),
    providerErrorButton
      .waitFor({ state: 'visible', timeout: 25_000 })
      .then(() => 'provider_error' as const),
  ]);

  if (streamOutcome === 'provider_error') {
    test.skip(
      true,
      'LLM provider unavailable: stream returned provider error before stop'
    );
  }

  await expect(stop).toBeVisible();
  await stop.click();

  await expect(stop).toBeHidden({ timeout: 15_000 });
  await expect(sendButton).toBeVisible({ timeout: 15_000 });
  await expect(
    page.locator('.message-bubble.user').filter({ hasText: /E2E stop probe/ })
  ).toBeVisible({ timeout: 20_000 });
  await input.fill('Composer re-enabled probe');
  await expect(sendButton).toBeEnabled({ timeout: 5_000 });
});
