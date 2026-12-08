export type UpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; version: string }
  | { state: 'not-available' }
  | { state: 'downloading'; percent: number }
  | { state: 'downloaded'; version: string }
  | { state: 'error'; message: string };

export type CheckResultLike =
  | {
      updateInfo?: { version: string } | null;
    }
  | null
  | undefined;

export type CreateUpdateCheckerOptions = {
  canCheck: () => boolean;
  runCheck: () => Promise<CheckResultLike> | CheckResultLike;
  emit: (status: UpdateStatus) => void;
  getStatus: () => UpdateStatus;
};

export function createUpdateChecker(
  opts: CreateUpdateCheckerOptions
): () => Promise<UpdateStatus> {
  let checkInFlight: Promise<UpdateStatus> | null = null;

  return function checkForUpdates(): Promise<UpdateStatus> {
    if (checkInFlight) {
      return checkInFlight;
    }

    if (!opts.canCheck()) {
      const status: UpdateStatus = { state: 'not-available' };
      opts.emit(status);
      return Promise.resolve(status);
    }

    const inFlight = Promise.resolve()
      .then(async () => {
        opts.emit({ state: 'checking' });
        try {
          const result = await opts.runCheck();
          // electron-updater може випромінити 'error' і повернути null без reject
          if (
            opts.getStatus().state !== 'error' &&
            (!result?.updateInfo || opts.getStatus().state === 'checking')
          ) {
            opts.emit({ state: 'not-available' });
          }
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          opts.emit({ state: 'error', message: message || 'Update failed' });
        }
        return opts.getStatus();
      })
      .finally(() => {
        checkInFlight = null;
      });

    checkInFlight = inFlight;
    return inFlight;
  };
}
