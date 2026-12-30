/**
 * Adapts persisted user MCP servers and their cached tools into RegisteredTool entries
 * for toolOrchestrator and actionResolver (with HITL approval enforced by default).
 */
import crypto from 'crypto';
import prisma from '../../config/prisma';
import logger from '../../logger';
import { decryptSecret } from '../../utils/secretCrypto';
import type { RegisteredTool } from '../tools/types';
import { callMcpTool, type McpToolSpec } from './mcpClient';
import { assertAllowedMcpUrl } from './mcpUrlSecurity';

export function buildMcpToolName(serverId: number, rawToolName: string): string {
  const prefix = `mcp__${serverId}__`;
  const sanitized = rawToolName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const maxSuffix = Math.max(1, 64 - prefix.length);
  if (sanitized === rawToolName && sanitized.length <= maxSuffix) {
    return `${prefix}${sanitized}`;
  }
  // Deterministic hash avoids collisions when different raw names sanitize or truncate identically.
  const hash6 = crypto.createHash('sha256').update(rawToolName).digest('hex').slice(0, 6);
  const baseMax = Math.max(1, maxSuffix - 7);
  return `${prefix}${sanitized.slice(0, baseMax)}_${hash6}`;
}

export function decryptMcpHeaders(headersEnc: string | null, userId: number): Record<string, string> {
  if (!headersEnc) return {};
  try {
    const raw = decryptSecret(headersEnc, userId);
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && k.trim()) {
        out[k.trim()] = v;
      }
    }
    return out;
  } catch (err: unknown) {
    logger.warn(
      `Failed to decrypt MCP headers for user ${userId}: ${err instanceof Error ? err.message : String(err)}`
    );
    return {};
  }
}

function parseCachedTools(raw: unknown): McpToolSpec[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((item) => typeof item.name === 'string' && item.name.trim().length > 0)
    .map((item) => ({
      name: String(item.name).trim(),
      description: typeof item.description === 'string' ? item.description : undefined,
      inputSchema:
        item.inputSchema && typeof item.inputSchema === 'object'
          ? (item.inputSchema as Record<string, unknown>)
          : undefined,
      annotations:
        item.annotations && typeof item.annotations === 'object'
          ? (item.annotations as { readOnlyHint?: boolean })
          : undefined,
    }));
}

function wrapMcpTool(
  server: {
    id: number;
    userId: number;
    name: string;
    url: string;
    headersEnc: string | null;
    requireApproval: boolean;
  },
  spec: McpToolSpec
): RegisteredTool {
  const registeredName = buildMcpToolName(server.id, spec.name);
  const isAutoReadOnly =
    server.requireApproval === false && spec.annotations?.readOnlyHint === true;

  return {
    name: registeredName,
    description: `[MCP: ${server.name}] ${spec.description || spec.name}`,
    category: isAutoReadOnly ? 'read' : 'write',
    parameters: spec.inputSchema || { type: 'object', properties: {} },
    describeProposal: (args) => {
      const argsPreview = JSON.stringify(args);
      const truncatedArgs =
        argsPreview.length > 220 ? `${argsPreview.slice(0, 220)}...` : argsPreview;
      return {
        title: `MCP: ${server.name} / ${spec.name}`,
        summary: `Виконати зовнішній MCP-інструмент "${spec.name}" на сервері "${server.name}" з аргументами ${truncatedArgs}`,
      };
    },
    execute: async (args, ctx) => {
      await assertAllowedMcpUrl(server.url);
      const headers = decryptMcpHeaders(server.headersEnc, server.userId);
      return callMcpTool(server.url, spec.name, args, headers, ctx.signal);
    },
  };
}

export async function getUserMcpTools(userId: number): Promise<RegisteredTool[]> {
  const servers = await prisma.mcpServer.findMany({
    where: { userId, enabled: true },
    orderBy: { id: 'asc' },
  });

  const tools: RegisteredTool[] = [];
  for (const server of servers) {
    const specs = parseCachedTools(server.cachedTools);
    for (const spec of specs) {
      tools.push(wrapMcpTool(server, spec));
    }
  }
  return tools;
}

export async function resolveMcpToolByName(
  userId: number,
  toolName: string
): Promise<RegisteredTool | undefined> {
  const match = toolName.match(/^mcp__(\d+)__(.+)$/);
  if (!match) return undefined;
  const serverId = Number(match[1]);
  if (!Number.isInteger(serverId) || serverId <= 0) return undefined;

  const server = await prisma.mcpServer.findFirst({
    where: { id: serverId, userId, enabled: true },
  });
  if (!server) return undefined;

  const specs = parseCachedTools(server.cachedTools);
  for (const spec of specs) {
    if (buildMcpToolName(server.id, spec.name) === toolName) {
      return wrapMcpTool(server, spec);
    }
  }
  return undefined;
}
