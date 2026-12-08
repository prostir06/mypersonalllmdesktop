/**
 * IPC handlers exposed to preload (validated in main process).
 */
import { BrowserWindow, ipcMain, shell } from 'electron';
import type { ElectronNavigatePayload } from './electronBridge';
import { parseOpenExternalUrl } from './ipcContract';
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

export function registerIpcHandlers(): void {
  ipcMain.handle('electron:getBackendUrl', () => backendOrigin);

  ipcMain.handle('electron:openExternal', async (_event, url: unknown) => {
    const safe = parseOpenExternalUrl(url);
    await shell.openExternal(safe);
  });

  ipcMain.handle('electron:isDesktopApp', () => true);

  ipcMain.handle('electron:getPendingDeepLink', () =>
    consumePendingDeepLink()
  );

  ipcMain.handle('electron:checkForUpdates', async () => {
    const status = await checkForUpdates();
    return status;
  });

  ipcMain.handle('electron:getUpdateStatus', () => getUpdateStatus());

  ipcMain.handle('electron:quitAndInstall', () => {
    quitAndInstall();
  });
}
