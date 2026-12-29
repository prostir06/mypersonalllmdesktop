import axios from 'axios';
import { toast } from 'react-toastify';
import type { AuthRefreshResponse } from '../../types/api';
import {
  getAccessToken,
  setAccessToken,
  subscribeAccessToken,
} from '../authToken';
import { translateCurrent } from '../../i18n/messages';

export const API_URL = import.meta.env.VITE_API_URL || '/api';

/** Error raised when refresh fails for an interactive/non-silent request. */
export class SessionExpiredError extends Error {
  constructor(
    message: string = translateCurrent('hooksUi.auth.sessionExpired'),
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = 'SessionExpiredError';
  }
}

/** Type guard matching SessionExpiredError instances and name-compatible errors. */
export function isSessionExpiredError(
  err: unknown
): err is SessionExpiredError {
  return (
    err instanceof SessionExpiredError ||
    (typeof err === 'object' &&
      err !== null &&
      (err as { name?: string }).name === 'SessionExpiredError')
  );
}

let refreshPromise: Promise<string> | null = null;
let sessionExpiredNotified = false;
let inFlightNotifyOnFailure = false;

if (typeof subscribeAccessToken === 'function') {
  subscribeAccessToken((token) => {
    if (token) {
      sessionExpiredNotified = false;
    }
  });
}

/** Clear token, toast, redirect to login once per expired session (no-op on auth pages). */
export function notifySessionExpired(): void {
  setAccessToken(null);
  if (sessionExpiredNotified) return;

  const onAuthPage = ['/login', '/register'].includes(window.location.pathname);
  if (!onAuthPage) {
    sessionExpiredNotified = true;
    toast.warn(translateCurrent('hooksUi.auth.sessionExpired'));
    setTimeout(() => {
      window.location.href = '/login';
    }, 1500);
  }
}

/**
 * Single-flight refresh: concurrent callers share one POST /auth/refresh.
 * Silent callers clear token on failure without notifying; non-silent callers
 * notify once and reject with SessionExpiredError.
 */
export function refreshAccessToken(opts?: {
  silent?: boolean;
}): Promise<string> {
  const notifyOnFailure = !opts?.silent;
  if (refreshPromise) {
    if (notifyOnFailure) {
      inFlightNotifyOnFailure = true;
    }
    return refreshPromise;
  }

  inFlightNotifyOnFailure = notifyOnFailure;

  refreshPromise = axios
    .post<AuthRefreshResponse>(
      `${API_URL}/auth/refresh`,
      {},
      { withCredentials: true }
    )
    .then(({ data }) => {
      sessionExpiredNotified = false;
      setAccessToken(data.token);
      return data.token;
    })
    .catch((err: unknown) => {
      if (inFlightNotifyOnFailure) {
        notifySessionExpired();
        throw new SessionExpiredError(undefined, { cause: err });
      }
      setAccessToken(null);
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
      inFlightNotifyOnFailure = false;
    });

  return refreshPromise;
}

/** Await any in-flight refresh and return the latest access token. */
export async function waitForPendingRefresh(): Promise<string | null> {
  if (refreshPromise) {
    try {
      await refreshPromise;
    } catch {
      // Refresh failure is handled by the refresh caller; return current token state.
    }
  }
  return getAccessToken();
}

/** Test helper — reset in-flight and notification state between cases. */
export function resetAuthRefreshState(): void {
  refreshPromise = null;
  sessionExpiredNotified = false;
  inFlightNotifyOnFailure = false;
}
