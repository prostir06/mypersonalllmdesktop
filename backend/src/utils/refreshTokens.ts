import crypto from 'crypto';
import type { Response } from 'express';
import prisma from '../config/prisma';

export const REFRESH_COOKIE = 'refresh_token';

/** Parse a single named cookie from the raw `Cookie` request header. */
export function readCookie(
  cookieHeader: string | undefined,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    const raw = trimmed.slice(prefix.length);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

function refreshTtlMs(): number {
  const raw = process.env.JWT_REFRESH_EXPIRE || '30d';
  const match = /^(\d+)([smhd])$/i.exec(raw.trim());
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const n = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const mult =
    unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return n * mult;
}

export function hashRefreshToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function resolveCookieSecure(): boolean {
  const raw = process.env.COOKIE_SECURE?.trim().toLowerCase();
  if (raw !== undefined && raw !== '') {
    return raw === 'true' || raw === '1';
  }
  return process.env.NODE_ENV === 'production';
}

export function cookieOptions() {
  const maxAge = refreshTtlMs();
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/api/auth',
    secure: resolveCookieSecure(),
    maxAge,
  };
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/api/auth',
    secure: resolveCookieSecure(),
  });
}

export function setRefreshCookie(res: Response, rawToken: string): void {
  res.cookie(REFRESH_COOKIE, rawToken, cookieOptions());
}

/** Create a new refresh token row; returns raw token for the cookie. */
export async function issueRefreshToken(userId: number): Promise<string> {
  const raw = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(raw);
  const expiresAt = new Date(Date.now() + refreshTtlMs());

  await prisma.refreshToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  return raw;
}

export async function rotateRefreshToken(
  rawToken: string,
  opts?: { onBlocked?: () => void }
): Promise<{ userId: number; raw: string } | null> {
  const tokenHash = hashRefreshToken(rawToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (!existing) {
    return null;
  }

  // Reuse of an already-rotated/revoked token → revoke all sessions for that user
  if (existing.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: existing.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return null;
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  // Conditional revoke: only one concurrent winner gets count=1
  const claimed = await prisma.refreshToken.updateMany({
    where: { id: existing.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  if (claimed.count !== 1) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: existing.userId },
    select: { id: true, blocked: true },
  });
  if (!user) {
    return null;
  }
  if (user.blocked) {
    opts?.onBlocked?.();
    return null;
  }

  const raw = await issueRefreshToken(existing.userId);
  return { userId: existing.userId, raw };
}

export async function purgeExpiredRefreshTokens(
  now = new Date()
): Promise<number> {
  const revokedCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const result = await prisma.refreshToken.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: now } },
        { revokedAt: { lt: revokedCutoff } },
      ],
    },
  });
  return result.count;
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = hashRefreshToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllRefreshTokens(userId: number): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
