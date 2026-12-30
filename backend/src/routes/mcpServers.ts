import express, { type Response } from 'express';
import type { Prisma } from '../generated/prisma/client';
import prisma from '../config/prisma';
import logger from '../logger';
import auth from '../middleware/auth';
import type { AuthRequest } from '../types/express';
import { encryptSecret } from '../utils/secretCrypto';
import { UrlNotAllowedError } from '../utils/urlAllowlist';
import { listMcpTools } from '../services/mcp/mcpClient';
import { decryptMcpHeaders } from '../services/mcp/mcpToolAdapter';
import { assertAllowedMcpUrl } from '../services/mcp/mcpUrlSecurity';

const router = express.Router();

function parseHeadersInput(raw: unknown): Record<string, string> | undefined | null {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim();
    if (!key || key.length > 100 || typeof v !== 'string' || v.length > 2000) {
      return null;
    }
    out[key] = v;
  }
  return out;
}

interface ParsedCreatePayload {
  name: string;
  url: string;
  headers?: Record<string, string>;
  enabled: boolean;
  requireApproval: boolean;
}

function parseCreatePayload(body: unknown): ParsedCreatePayload | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const url = typeof b.url === 'string' ? b.url.trim() : '';
  if (!name || name.length > 100 || !url || url.length > 500) return null;
  const headers = parseHeadersInput(b.headers);
  if (headers === null) return null;
  if (b.enabled !== undefined && typeof b.enabled !== 'boolean') return null;
  if (b.requireApproval !== undefined && typeof b.requireApproval !== 'boolean') return null;
  return {
    name,
    url,
    headers,
    enabled: b.enabled ?? true,
    requireApproval: b.requireApproval ?? true,
  };
}

interface ParsedUpdatePayload {
  name?: string;
  url?: string;
  headers?: Record<string, string>;
  clearHeaders?: boolean;
  enabled?: boolean;
  requireApproval?: boolean;
}

function parseUpdatePayload(body: unknown): ParsedUpdatePayload | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const out: ParsedUpdatePayload = {};
  if (b.name !== undefined) {
    if (typeof b.name !== 'string' || !b.name.trim() || b.name.trim().length > 100) return null;
    out.name = b.name.trim();
  }
  if (b.url !== undefined) {
    if (typeof b.url !== 'string' || !b.url.trim() || b.url.trim().length > 500) return null;
    out.url = b.url.trim();
  }
  if (b.headers !== undefined) {
    const headers = parseHeadersInput(b.headers);
    if (headers === null) return null;
    out.headers = headers;
  }
  if (b.clearHeaders !== undefined) {
    if (typeof b.clearHeaders !== 'boolean') return null;
    out.clearHeaders = b.clearHeaders;
  }
  if (b.enabled !== undefined) {
    if (typeof b.enabled !== 'boolean') return null;
    out.enabled = b.enabled;
  }
  if (b.requireApproval !== undefined) {
    if (typeof b.requireApproval !== 'boolean') return null;
    out.requireApproval = b.requireApproval;
  }
  return out;
}

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function serializeServer(
  row: {
    id: number;
    name: string;
    url: string;
    headersEnc: string | null;
    enabled: boolean;
    requireApproval: boolean;
    cachedTools: unknown;
    lastCheckedAt: Date | null;
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  userId: number
) {
  const headers = decryptMcpHeaders(row.headersEnc, userId);
  const tools = Array.isArray(row.cachedTools) ? row.cachedTools : [];
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    enabled: row.enabled,
    requireApproval: row.requireApproval,
    hasHeaders: Boolean(row.headersEnc),
    headerKeys: Object.keys(headers),
    toolsCount: tools.length,
    cachedTools: tools,
    lastCheckedAt: row.lastCheckedAt,
    lastError: row.lastError,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const rows = await prisma.mcpServer.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
    });
    res.json({ servers: rows.map((row) => serializeServer(row, userId)) });
  } catch (err: unknown) {
    logger.error(`Failed to list MCP servers: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to load MCP servers' });
  }
});

router.post('/', auth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const data = parseCreatePayload(req.body);
  if (!data) {
    res.status(400).json({ error: 'Invalid MCP server payload' });
    return;
  }

  try {
    await assertAllowedMcpUrl(data.url);

    const headersEnc =
      data.headers && Object.keys(data.headers).length > 0
        ? encryptSecret(JSON.stringify(data.headers), userId)
        : null;

    const created = await prisma.mcpServer.create({
      data: {
        userId,
        name: data.name,
        url: data.url,
        headersEnc,
        enabled: data.enabled,
        requireApproval: data.requireApproval,
      },
    });
    res.status(201).json({ server: serializeServer(created, userId) });
  } catch (err: unknown) {
    if (err instanceof UrlNotAllowedError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2002') {
      res.status(409).json({ error: 'MCP server with this name already exists' });
      return;
    }
    logger.error(`Failed to create MCP server: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to create MCP server' });
  }
});

router.put('/:id', auth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const id = parseId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid MCP server id' });
    return;
  }

  const data = parseUpdatePayload(req.body);
  if (!data) {
    res.status(400).json({ error: 'Invalid MCP server update' });
    return;
  }

  try {
    const existing = await prisma.mcpServer.findFirst({ where: { id, userId } });
    if (!existing) {
      res.status(404).json({ error: 'MCP server not found' });
      return;
    }

    if (data.url !== undefined) {
      await assertAllowedMcpUrl(data.url);
    }

    let nextHeadersEnc = existing.headersEnc;
    if (data.clearHeaders) {
      nextHeadersEnc = null;
    } else if (data.headers !== undefined) {
      nextHeadersEnc =
        Object.keys(data.headers).length > 0
          ? encryptSecret(JSON.stringify(data.headers), userId)
          : null;
    }

    const updated = await prisma.mcpServer.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.url !== undefined ? { url: data.url } : {}),
        ...(data.enabled !== undefined ? { enabled: data.enabled } : {}),
        ...(data.requireApproval !== undefined
          ? { requireApproval: data.requireApproval }
          : {}),
        headersEnc: nextHeadersEnc,
      },
    });
    res.json({ server: serializeServer(updated, userId) });
  } catch (err: unknown) {
    if (err instanceof UrlNotAllowedError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2002') {
      res.status(409).json({ error: 'MCP server with this name already exists' });
      return;
    }
    logger.error(`Failed to update MCP server: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to update MCP server' });
  }
});

router.delete('/:id', auth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const id = parseId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid MCP server id' });
    return;
  }

  try {
    const deleted = await prisma.mcpServer.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) {
      res.status(404).json({ error: 'MCP server not found' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (err: unknown) {
    logger.error(`Failed to delete MCP server: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to delete MCP server' });
  }
});

router.post('/:id/test', auth, async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const id = parseId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid MCP server id' });
    return;
  }

  try {
    const server = await prisma.mcpServer.findFirst({ where: { id, userId } });
    if (!server) {
      res.status(404).json({ error: 'MCP server not found' });
      return;
    }

    await assertAllowedMcpUrl(server.url);
    const headers = decryptMcpHeaders(server.headersEnc, userId);

    try {
      const tools = await listMcpTools(server.url, headers);
      const updated = await prisma.mcpServer.update({
        where: { id: server.id },
        data: {
          cachedTools: tools as unknown as Prisma.InputJsonValue,
          lastCheckedAt: new Date(),
          lastError: null,
        },
      });
      res.json({ ok: true, server: serializeServer(updated, userId), tools });
    } catch (connErr: unknown) {
      const message = connErr instanceof Error ? connErr.message : String(connErr);
      const updated = await prisma.mcpServer.update({
        where: { id: server.id },
        data: {
          lastCheckedAt: new Date(),
          lastError: message.slice(0, 1000),
        },
      });
      res.status(502).json({
        ok: false,
        error: message,
        server: serializeServer(updated, userId),
        tools: [],
      });
    }
  } catch (err: unknown) {
    if (err instanceof UrlNotAllowedError) {
      res.status(400).json({ error: err.message });
      return;
    }
    logger.error(`Failed to test MCP server: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to test MCP server' });
  }
});

export default router;
