import { isAllowedAppOrigin, isSafeExternalUrl } from './security';

export const IPC_HANDLE_CHANNELS = [
  'electron:getBackendUrl',
  'electron:openExternal',
  'electron:isDesktopApp',
  'electron:getPendingDeepLink',
  'electron:checkForUpdates',
  'electron:getUpdateStatus',
  'electron:quitAndInstall',
] as const;

export function parseOpenExternalUrl(url: unknown): string {
  if (typeof url !== 'string' || !isSafeExternalUrl(url)) {
    throw new Error('Invalid external URL');
  }
  return url;
}

export function assertAllowedIpcSender(
  senderFrameUrl: string | undefined | null,
  isMainFrame: boolean,
  allowedOrigins: Iterable<string>
): void {
  if (
    !isMainFrame ||
    !senderFrameUrl ||
    !isAllowedAppOrigin(senderFrameUrl, allowedOrigins)
  ) {
    throw new Error('Unauthorized IPC sender');
  }
}
