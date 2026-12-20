import type { Request, Response, NextFunction } from 'express';
import { jsonError } from '../utils/httpJson';

function allowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:3000';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Origin / Fetch-Metadata CSRF guard for cookie-authenticated endpoints
 * (`POST /api/auth/refresh` and `POST /api/auth/logout`).
 */
export function csrfOriginGuard(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const fetchSite = req.header('Sec-Fetch-Site')?.toLowerCase();
  if (fetchSite === 'cross-site') {
    jsonError(res, req, 403, 'Cross-site request blocked');
    return;
  }

  const origin = req.header('Origin');
  if (origin && !allowedOrigins().includes(origin)) {
    jsonError(res, req, 403, 'Invalid request origin');
    return;
  }

  next();
}
