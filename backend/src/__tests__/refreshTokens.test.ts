jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  },
}));

import prisma from '../config/prisma';
import {
  cookieOptions,
  hashRefreshToken,
  purgeExpiredRefreshTokens,
  rotateRefreshToken,
} from '../utils/refreshTokens';

const mockedPrisma = prisma as unknown as {
  refreshToken: {
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
    deleteMany: jest.Mock;
  };
  user: {
    findUnique: jest.Mock;
  };
};

describe('rotateRefreshToken reuse detection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPrisma.user.findUnique.mockResolvedValue({ id: 7, blocked: false });
  });

  it('revokes all user tokens when a revoked refresh token is presented again', async () => {
    const raw = 'stolen-reuse-token';
    mockedPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 9,
      userId: 42,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
    });
    mockedPrisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });

    const result = await rotateRefreshToken(raw);

    expect(result).toBeNull();
    expect(mockedPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 42, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mockedPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('does not revoke-all when token is unknown', async () => {
    mockedPrisma.refreshToken.findUnique.mockResolvedValue(null);

    const result = await rotateRefreshToken('unknown');

    expect(result).toBeNull();
    expect(mockedPrisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('rotates only when conditional revoke wins (count=1)', async () => {
    const raw = 'live-token';
    mockedPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 3,
      userId: 7,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    mockedPrisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 1 });
    mockedPrisma.refreshToken.create.mockResolvedValue({
      id: 4,
      userId: 7,
      tokenHash: 'new',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const result = await rotateRefreshToken(raw);

    expect(result).toEqual({ userId: 7, raw: expect.any(String) });
    expect(mockedPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 3, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mockedPrisma.refreshToken.update).not.toHaveBeenCalled();
    expect(mockedPrisma.refreshToken.create).toHaveBeenCalled();
  });

  it('returns null without issuing when concurrent rotate already revoked (count=0)', async () => {
    const raw = 'raced-token';
    mockedPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 3,
      userId: 7,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    mockedPrisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 0 });

    const result = await rotateRefreshToken(raw);

    expect(result).toBeNull();
    expect(mockedPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('concurrent rotations: only one wins', async () => {
    const raw = 'concurrent-token-test';
    const row = {
      id: 10,
      userId: 5,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    };

    // Both calls find the token, but only the first updateMany succeeds.
    mockedPrisma.refreshToken.findUnique
      .mockResolvedValueOnce(row)
      .mockResolvedValueOnce(row);
    mockedPrisma.refreshToken.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    mockedPrisma.refreshToken.create.mockResolvedValue({
      id: 11,
      userId: 5,
      tokenHash: 'new-hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });

    const [r1, r2] = await Promise.all([
      rotateRefreshToken(raw),
      rotateRefreshToken(raw),
    ]);

    const results = [r1, r2];
    const winners = results.filter(Boolean);
    const losers = results.filter((r) => r === null);
    expect(winners.length).toBe(1);
    expect(losers.length).toBe(1);
  });

  it('does not mint orphan token when user is deleted or blocked', async () => {
    const raw = 'orphan-token';
    mockedPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 12,
      userId: 99,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    mockedPrisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    mockedPrisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(rotateRefreshToken(raw)).resolves.toBeNull();
    expect(mockedPrisma.refreshToken.create).not.toHaveBeenCalled();

    mockedPrisma.user.findUnique.mockResolvedValueOnce({ id: 99, blocked: true });
    let sawBlocked = false;
    await expect(
      rotateRefreshToken(raw, {
        onBlocked: () => {
          sawBlocked = true;
        },
      })
    ).resolves.toBeNull();
    expect(sawBlocked).toBe(true);
    expect(mockedPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('respects COOKIE_SECURE override in cookieOptions', () => {
    const prevSecure = process.env.COOKIE_SECURE;
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      process.env.COOKIE_SECURE = 'false';
      expect(cookieOptions().secure).toBe(false);

      process.env.NODE_ENV = 'development';
      process.env.COOKIE_SECURE = 'true';
      expect(cookieOptions().secure).toBe(true);
    } finally {
      if (prevSecure === undefined) delete process.env.COOKIE_SECURE;
      else process.env.COOKIE_SECURE = prevSecure;
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
    }
  });

  it('purgeExpiredRefreshTokens removes expired and 7d-old revoked rows', async () => {
    const now = new Date('2026-12-01T12:00:00.000Z');
    mockedPrisma.refreshToken.deleteMany.mockResolvedValue({ count: 4 });
    await expect(purgeExpiredRefreshTokens(now)).resolves.toBe(4);
    expect(mockedPrisma.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { expiresAt: { lt: now } },
          { revokedAt: { lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } },
        ],
      },
    });
  });
});
