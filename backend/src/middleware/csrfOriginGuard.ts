import type { Request, Response, NextFunction } from 'express';
import { getAllowedOrigins } from '../config/cors';
import logger from '../logger';
import { jsonError } from '../utils/httpJson';

function requestIdOf(req: Request): string | undefined {
  return (req as { id?: string }).id;
}

/**
 * Origin / Fetch-Metadata / Referer CSRF guard for cookie-authenticated endpoints
 * (`POST /api/auth/refresh` and `POST /api/auth/logout`).
 */
export function csrfOriginGuard(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const fetchSite = req.header('Sec-Fetch-Site')?.toLowerCase();
  if (fetchSite === 'cross-site') {
    logger.warn('CSRF guard blocked cross-site request', {
      requestId: requestIdOf(req),
      method: req.method,
      path: req.originalUrl,
      secFetchSite: fetchSite,
    });
    jsonError(res, req, 403, 'Cross-site request blocked');
    return;
  }

  const allowed = getAllowedOrigins();
  const origin = req.header('Origin');
  if (origin !== undefined) {
    if (!allowed.includes(origin)) {
      logger.warn('CSRF guard blocked untrusted Origin', {
        requestId: requestIdOf(req),
        method: req.method,
        path: req.originalUrl,
        origin,
      });
      jsonError(res, req, 403, 'Invalid request origin');
      return;
    }
    next();
    return;
  }

  const referer = req.header('Referer');
  if (referer !== undefined) {
    let refererOrigin: string | null;
    try {
      refererOrigin = new URL(referer).origin;
    } catch {
      refererOrigin = null;
    }
    if (!refererOrigin || !allowed.includes(refererOrigin)) {
      logger.warn('CSRF guard blocked untrusted Referer', {
        requestId: requestIdOf(req),
        method: req.method,
        path: req.originalUrl,
        refererOrigin,
      });
      jsonError(res, req, 403, 'Invalid request origin');
      return;
    }
  }

  next();
}
