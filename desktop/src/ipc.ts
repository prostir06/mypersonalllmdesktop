/**
 * IPC handlers exposed to preload (validated in main process).
 */
import { BrowserWindow, ipcMain, shell } from 'electron';
import type { ElectronNavigatePayload } from './electronBridge';
import { assertAllowedIpcSender, parseOpenExternalUrl } from './ipcContract';
import {
  checkForUpdates,
  getUpdateStatus,
  quitAndInstall,
} from './updater';
import type { DeepLinkPayload } from './deepLinks';

let backendOrigin = 'http://127.0.0.1:5000';
let pendingDeepLink: DeepLinkPayload | null = null;

export function setBackendOrigin(origin: string): void {
  backendOrigin = origin;
}

export function setPendingDeepLink(link: DeepLinkPayload | null): void {
  pendingDeepLink = link;
}

export function consumePendingDeepLink(): DeepLinkPayload | null {
  const link = pendingDeepLink;
  pendingDeepLink = null;
  return link;
}

export function emitNavigate(
  win: BrowserWindow | null,
  payload: ElectronNavigatePayload
): void {
  if (!win || win.isDestroyed()) return;
  win.webContents.send('electron:navigate', payload);
}

export function emitCheckForUpdatesRequested(win: BrowserWindow | null): void {
  if (!win || win.isDestroyed()) return;
  win.webContents.send('electron:checkForUpdates');
}

export function registerIpcHandlers(
  allowedOrigins: Iterable<string>
): void {
  const verifySender = (event: Electron.IpcMainInvokeEvent): void => {
    const isMainFrame = Boolean(
      event.senderFrame && event.senderFrame === event.sender.mainFrame
    );
    assertAllowedIpcSender(event.senderFrame?.url, isMainFrame, allowedOrigins);
  };

  ipcMain.handle('electron:getBackendUrl', (event) => {
    verifySender(event);
    return backendOrigin;
  });

  ipcMain.handle('electron:openExternal', async (event, url: unknown) => {
    verifySender(event);
    const safe = parseOpenExternalUrl(url);
    await shell.openExternal(safe);
  });

  ipcMain.handle('electron:isDesktopApp', (event) => {
    verifySender(event);
    return true;
  });

  ipcMain.handle('electron:getPendingDeepLink', (event) => {
    verifySender(event);
    return consumePendingDeepLink();
  });

  ipcMain.handle('electron:checkForUpdates', async (event) => {
    verifySender(event);
    const status = await checkForUpdates();
    return status;
  });

  ipcMain.handle('electron:getUpdateStatus', (event) => {
    verifySender(event);
    return getUpdateStatus();
  });

  ipcMain.handle('electron:quitAndInstall', (event) => {
    verifySender(event);
    quitAndInstall();
  });
}
