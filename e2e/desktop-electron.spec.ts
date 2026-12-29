import path from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

test.skip(
  process.env.E2E_ELECTRON !== '1',
  'Set E2E_ELECTRON=1 to run Electron desktop smoke E2E'
);

test('Electron shell launches main window and exposes IPC bridge', async () => {
  const desktopDir = path.resolve(__dirname, '../desktop');
  const app = await electron.launch({
    args: [path.join(desktopDir, 'dist/main.js')],
    cwd: desktopDir,
  });

  try {
    const win = await app.firstWindow();
    await win.waitForLoadState('domcontentloaded');
    await expect(win).toHaveTitle(/LLM Assistant Studio/i);
    const isDesktop = await win.evaluate(async () => {
      const api = (window as unknown as { electron?: { isDesktopApp?: () => Promise<boolean> } })
        .electron;
      return api?.isDesktopApp ? api.isDesktopApp() : false;
    });
    expect(isDesktop).toBe(true);
  } finally {
    await app.close();
  }
});
