/**
 * Allowlist check for in-app navigations (Electron will-navigate).
 */
export function isAllowedAppOrigin(
  url: string,
  allowedOrigins: Iterable<string>
): boolean {
  try {
    const origin = new URL(url).origin;
    for (const allowed of allowedOrigins) {
      if (origin === allowed) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** External links opened from renderer via IPC (http/https/mailto only). */
export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

/**
 * Guard for setWindowOpenHandler / will-navigate delegation to shell.openExternal:
 * never delegate allowed in-app origins to the OS browser, and only allow safe schemes.
 */
export function shouldOpenExternally(
  url: string,
  allowedOrigins: Iterable<string>
): boolean {
  if (isAllowedAppOrigin(url, allowedOrigins)) return false;
  return isSafeExternalUrl(url);
}

/**
 * Allow Electron media permission requests only from the top-level main frame
 * on an allowed application origin (never from subframes or opaque origins).
 */
export function isAllowedMediaPermissionRequest(
  permission: string,
  details: {
    isMainFrame?: boolean;
    requestingUrl?: string;
    securityOrigin?: string;
  },
  allowedOrigins: Iterable<string>
): boolean {
  if (permission !== 'media') return false;
  if (details.isMainFrame !== true) return false;
  if (
    !details.requestingUrl ||
    !isAllowedAppOrigin(details.requestingUrl, allowedOrigins)
  ) {
    return false;
  }
  if (
    details.securityOrigin !== undefined &&
    !isAllowedAppOrigin(details.securityOrigin, allowedOrigins)
  ) {
    return false;
  }
  return true;
}

/**
 * Allow Electron media permission checks only from the top-level main frame
 * on an allowed application origin (fail closed on empty or opaque origins).
 */
export function isAllowedMediaPermissionCheck(
  permission: string,
  requestingOrigin: string,
  details: {
    isMainFrame?: boolean;
    securityOrigin?: string;
  },
  allowedOrigins: Iterable<string>
): boolean {
  if (permission !== 'media') return false;
  if (details.isMainFrame !== true) return false;
  const origin = details.securityOrigin || requestingOrigin;
  return Boolean(origin) && isAllowedAppOrigin(origin, allowedOrigins);
}

/** Baseline CSP for packaged static UI (API is same-origin via /api proxy). */
export const UI_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.gravatar.com; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

/** Isolated CSP for opaque-origin /artifact-sandbox.html iframe (sandbox="allow-scripts"). */
export const ARTIFACT_SANDBOX_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'";
