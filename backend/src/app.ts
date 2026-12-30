import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { getAllowedOrigins } from './config/cors';
import logger from './logger';
import errorHandler from './middleware/errorHandler';
import requestId from './middleware/requestId';
import requestLogger from './middleware/requestLogger';
import authRoutes from './routes/auth';
import auth from './middleware/auth';
import { chatRateKey, loginRateKey } from './middleware/rateKeys';
import chatRoutes from './routes/chat';
import modelsRoutes from './routes/models';
import settingsRoutes from './routes/settings';
import conversationsRoutes from './routes/conversations';
import usersRoutes from './routes/users';
import documentsRoutes from './routes/documents';
import promptsRoutes from './routes/prompts';
import systemRoutes from './routes/system';
import adminRoutes from './routes/admin';
import mcpServersRoutes from './routes/mcpServers';
import projectsRoutes from './routes/projects';
import prisma from './config/prisma';
import type { RequestWithId } from './types/express';

export function resolveTrustProxy(raw?: string): boolean | number | string {
  const trimmed = raw?.trim();
  if (!trimmed) return 1;
  const lower = trimmed.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

const app = express();
app.set('trust proxy', resolveTrustProxy(process.env.TRUST_PROXY));

app.use(helmet());
app.use(
  compression({
    filter: (req: Request, res: Response) => {
      const path = req.path || '';
      const url = req.url || '';
      if (path === '/api/chat/stream' || url.startsWith('/api/chat/stream')) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);
app.use(cors({
  origin: getAllowedOrigins(),
  credentials: true
}));
// Chat send/stream allow base64 image payloads; other API routes stay tightly bounded.
app.use('/api/chat/send', express.json({ limit: '10mb' }));
app.use('/api/chat/stream', express.json({ limit: '10mb' }));
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ limit: '256kb', extended: true }));
app.use(requestId);
app.use(requestLogger);

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 200 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 30 : 200,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => chatRateKey(req),
  message: { error: 'Chat rate limit reached. Please slow down.' }
});

const loginEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 10 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => loginRateKey(req),
  message: { error: 'Забагато спроб входу для цієї адреси. Спробуйте пізніше.' }
});

const heavyOpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => chatRateKey(req),
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many resource-intensive requests, please try again later.',
      requestId: (req as RequestWithId).id,
    });
  },
});

app.use('/api/', globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/login', loginEmailLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/refresh', authLimiter);
app.use('/api/chat/send', chatLimiter);
app.use('/api/chat/stream', chatLimiter);
app.post('/api/documents/upload', heavyOpLimiter);
app.post('/api/documents/:id/reindex', heavyOpLimiter);
app.post('/api/documents/:id/retry', heavyOpLimiter);
app.post('/api/chat/attachments', heavyOpLimiter);
app.post('/api/conversations/:conversationId/memory/refresh-summary', heavyOpLimiter);
app.post('/api/mcp-servers/:id/test', heavyOpLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/models', modelsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/prompts', promptsRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mcp-servers', mcpServersRoutes);
app.use('/api/projects', projectsRoutes);

async function pingDatabase(): Promise<'ok' | 'error'> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'ok';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn(`Health check DB ping failed: ${message}`);
    return 'error';
  }
}

app.get('/api/health', async (_req: Request, res: Response) => {
  const dbStatus = await pingDatabase();
  res.status(dbStatus === 'ok' ? 200 : 503).json({
    status: dbStatus === 'ok' ? 'OK' : 'DEGRADED',
    db: dbStatus,
  });
});

app.get('/api/health/details', auth, async (_req: Request, res: Response) => {
  const startTime = process.hrtime.bigint();
  const dbStatus = await pingDatabase();
  let dbLatencyMs: number | null = null;
  if (dbStatus === 'ok') {
    dbLatencyMs = Number(process.hrtime.bigint() - startTime) / 1e6;
  }

  const memoryMb = process.memoryUsage();
  const uptimeSeconds = process.uptime();
  const responseTimeMs = Number(process.hrtime.bigint() - startTime) / 1e6;

  res.status(dbStatus === 'ok' ? 200 : 503).json({
    status: dbStatus === 'ok' ? 'OK' : 'DEGRADED',
    db: dbStatus,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptime: {
      seconds: Math.floor(uptimeSeconds),
      human: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m`
    },
    database: {
      status: dbStatus,
      latencyMs: dbLatencyMs === null ? null : Math.round(dbLatencyMs),
    },
    memory: {
      heapUsedMb: Math.round(memoryMb.heapUsed / 1024 / 1024),
      heapTotalMb: Math.round(memoryMb.heapTotal / 1024 / 1024),
      rssMb: Math.round(memoryMb.rss / 1024 / 1024)
    },
    responseTimeMs: Math.round(responseTimeMs * 100) / 100
  });
});

app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Endpoint not found',
    requestId: (req as RequestWithId).id,
  });
});

app.use(errorHandler);

export default app;
