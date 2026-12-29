/**
 * Electron main: secure window; prod serves UI + /api proxy; dev loads Vite.
 */
import { app, BrowserWindow, dialog, session, shell } from 'electron';
import path from 'path';
import { resolveBackendOrigin, uiPort } from './backendUrl';
import {
  isAllowedAppOrigin,
  isAllowedMediaPermissionCheck,
  isAllowedMediaPermissionRequest,
  shouldOpenExternally,
} from './security';
import { openExternalIfSafe } from './externalLinks';
import {
  consumePendingDeepLink,
  emitCheckForUpdatesRequested,
  emitNavigate,
  registerIpcHandlers,
  setBackendOrigin,
  setPendingDeepLink,
} from './ipc';
import { startUiServer, type UiServer } from './uiServer';
import {
  assertUiRootExists,
  packagedUiRoot,
  unpackagedUiRoot,
} from './uiPaths';
import { createTray, destroyTray } from './tray';
import { initUpdater, checkForUpdates } from './updater';
import {
  DEEP_LINK_PROTOCOL,
  findDeepLinkArg,
  parseDeepLink,
  type DeepLinkPayload,
} from './deepLinks';
import { fireAndForget } from './asyncFire';
import { unavailableDialogMessage } from './startupError';

const isDev = process.env.ELECTRON_DEV === '1';

let mainWindow: BrowserWindow | null = null;
let uiServer: UiServer | null = null;
const allowedOrigins = new Set<string>();

type AppWithQuitFlag = typeof app & { isQuitting?: boolean };

function deliverDeepLink(payload: DeepLinkPayload): void {
  const win = mainWindow;
  if (!win || win.isDestroyed()) {
    setPendingDeepLink(payload);
    return;
  }

  if (win.webContents.isLoading()) {
    setPendingDeepLink(payload);
    win.webContents.once('did-finish-load', () => {
      const pending = consumePendingDeepLink();
      if (pending && !win.isDestroyed()) {
        win.webContents.send('electron:deepLink', pending);
      }
    });
    return;
  }

  win.webContents.send('electron:deepLink', payload);
  win.show();
  win.focus();
}

function handleDeepLinkUrl(raw: string): void {
  const payload = parseDeepLink(raw);
  if (!payload) return;
  deliverDeepLink(payload);
}

function preloadPath(): string {
  return path.join(__dirname, 'preload.js');
}

function reportUiUnavailable(err: unknown): void {
  const detail = err instanceof Error ? err.message : String(err);
  console.error('Failed to start Electron UI:', detail);
  dialog.showErrorBox('LLM Assistant Studio', unavailableDialogMessage(err));
}

function showMainWindow(): BrowserWindow | null {
  const win = mainWindow;
  if (!win || win.isDestroyed()) return null;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  return win;
}

async function createWindow(): Promise<void> {
  allowedOrigins.clear();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'LLM Assistant Studio',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    if (isDev) {
      mainWindow?.webContents.openDevTools({ mode: 'detach' });
    }
  });

  mainWindow.on('close', (event) => {
    const quitting = (app as AppWithQuitFlag).isQuitting;
    if (!quitting && process.platform !== 'darwin') {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (shouldOpenExternally(url, allowedOrigins)) {
      fireAndForget(
        openExternalIfSafe(url, (safe) => shell.openExternal(safe)),
        (err) => {
          console.warn('openExternal failed:', err);
        }
      );
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isAllowedAppOrigin(url, allowedOrigins)) return;
    event.preventDefault();
    if (shouldOpenExternally(url, allowedOrigins)) {
      fireAndForget(
        openExternalIfSafe(url, (safe) => shell.openExternal(safe)),
        (err) => {
          console.warn('openExternal failed:', err);
        }
      );
    }
  });

  mainWindow.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });

  session.defaultSession.setPermissionRequestHandler(
    (wc, permission, callback, details) => {
      const securityOrigin =
        'securityOrigin' in details ? details.securityOrigin : undefined;
      callback(
        isAllowedAppOrigin(wc.getURL(), allowedOrigins) &&
          isAllowedMediaPermissionRequest(
            permission,
            {
              isMainFrame: details.isMainFrame,
              requestingUrl: details.requestingUrl,
              securityOrigin,
            },
            allowedOrigins
          )
      );
    }
  );

  session.defaultSession.setPermissionCheckHandler(
    (wc, permission, requestingOrigin, details) =>
      Boolean(wc && isAllowedAppOrigin(wc.getURL(), allowedOrigins)) &&
      isAllowedMediaPermissionCheck(
        permission,
        requestingOrigin,
        details,
        allowedOrigins
      )
  );

  if (isDev) {
    const viteUrl = process.env.VITE_DEV_SERVER || 'http://localhost:3000';
    setBackendOrigin(resolveBackendOrigin());
    allowedOrigins.add(new URL(viteUrl).origin);
    await mainWindow.loadURL(viteUrl);
    return;
  }

  const backendOrigin = resolveBackendOrigin();
  setBackendOrigin(backendOrigin);
  const port = uiPort();
  const rawRoot = app.isPackaged
    ? packagedUiRoot(process.resourcesPath)
    : unpackagedUiRoot(__dirname);
  const uiRoot = assertUiRootExists(rawRoot);

  uiServer = await startUiServer({ uiRoot, backendOrigin, port });
  const uiOrigin = `http://127.0.0.1:${uiServer.port}`;
  allowedOrigins.add(uiOrigin);
  await mainWindow.loadURL(uiOrigin);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId('com.mypersonalllmdesktop.app');

  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(DEEP_LINK_PROTOCOL, process.execPath, [
        path.resolve(process.argv[1]),
      ]);
    }
  } else {
    app.setAsDefaultProtocolClient(DEEP_LINK_PROTOCOL);
  }

  app.on('second-instance', (_event, argv) => {
    const url = findDeepLinkArg(argv);
    if (url) handleDeepLinkUrl(url);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.on('open-url', (event, url) => {
    event.preventDefault();
    handleDeepLinkUrl(url);
  });

  app.whenReady().then(() => {
    registerIpcHandlers(allowedOrigins);
    initUpdater(() => mainWindow);
    createTray({
      getMainWindow: () => mainWindow,
      onOpenSettings: () => {
        const win = showMainWindow();
        emitNavigate(win, { path: '/settings' });
      },
      onCheckForUpdates: () => {
        const win = showMainWindow();
        emitCheckForUpdatesRequested(win);
        fireAndForget(checkForUpdates(), (err) => {
          console.warn('checkForUpdates failed:', err);
        });
      },
    });

    void createWindow()
      .then(() => {
        const launchLink = findDeepLinkArg(process.argv);
        if (launchLink) handleDeepLinkUrl(launchLink);

        if (app.isPackaged) {
          fireAndForget(checkForUpdates(), (err) => {
            console.warn('checkForUpdates failed:', err);
          });
        }
      })
      .catch((err) => {
        reportUiUnavailable(err);
        app.quit();
      });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        // Same failure path as cold start — log; do not quit (user may reopen).
        fireAndForget(createWindow(), (err) => {
          reportUiUnavailable(err);
        });
      } else {
        showMainWindow();
      }
    });
  }).catch((err: unknown) => {
    reportUiUnavailable(err);
    app.quit();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    (app as AppWithQuitFlag).isQuitting = true;
    destroyTray();
    const closing = uiServer?.close();
    if (closing) {
      fireAndForget(closing, (err) => {
        console.warn('UI server close failed:', err);
      });
    }
    uiServer = null;
  });
}
