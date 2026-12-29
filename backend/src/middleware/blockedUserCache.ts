import prisma from '../config/prisma';

const CACHE_TTL_MS = 15_000;

interface BlockedEntry {
  blocked: boolean;
  expiresAt: number;
}

const cache = new Map<number, BlockedEntry>();

/** Checks whether a user is blocked, using a short TTL cache invalidated on admin updates. */
export async function isUserBlocked(userId: number): Promise<boolean> {
  const now = Date.now();
  const hit = cache.get(userId);
  if (hit && now <= hit.expiresAt) {
    return hit.blocked;
  }

  if (typeof prisma.user?.findUnique !== 'function') {
    return false;
  }

  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { blocked: true },
  });
  const blocked = Boolean(row?.blocked);
  cache.set(userId, { blocked, expiresAt: now + CACHE_TTL_MS });
  return blocked;
}

export function setUserBlockedCache(userId: number, blocked: boolean): void {
  cache.set(userId, { blocked, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function clearBlockedUserCache(): void {
  cache.clear();
}
