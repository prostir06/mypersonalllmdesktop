import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import logger from '../logger';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaPool?: pg.Pool | null;
};

let activePool: pg.Pool | null = globalForPrisma.prismaPool ?? null;

function createAdapter(): PrismaPg {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const maxRaw = process.env.DB_POOL_MAX;
  const max = maxRaw ? Number.parseInt(maxRaw, 10) : 10;

  if (Number.isFinite(max) && max > 0) {
    const pool = new pg.Pool({
      connectionString,
      max,
      idleTimeoutMillis: 30_000,
    });
    // Без обробника подія 'error' на idle-клієнті падає як uncaughtException
    pool.on('error', (err: Error) => {
      logger.error(`Postgres pool idle client error: ${err.message}`);
    });
    activePool = pool;
    if (process.env.NODE_ENV !== 'production') {
      globalForPrisma.prismaPool = pool;
    }
    return new PrismaPg(pool);
  }

  return new PrismaPg({ connectionString });
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    adapter: createAdapter(),
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function disconnectPrisma(): Promise<void> {
  try {
    await prisma.$disconnect();
  } finally {
    const pool = activePool;
    activePool = null;
    globalForPrisma.prisma = undefined;
    globalForPrisma.prismaPool = null;
    if (pool) {
      await pool.end();
    }
  }
}

export default prisma;
