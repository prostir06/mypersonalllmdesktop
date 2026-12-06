/**
 * Thin HTTP/SSE adapters over ChatService. Rate limits stay in server.js.
 */
import { Response, NextFunction } from 'express';
import ChatService from '../services/ChatService';
import logger from '../logger';
import {
  bindClientAbortSignal,
  isAbortError,
} from '../utils/requestAbort';
import { jsonError } from '../utils/httpJson';
import { parsePositiveIntId } from '../utils/parseId';
import { beginSseStream, writeSse, writeSseEvent } from '../utils/sse';
import {
  isChatError,
  validateChatMessage,
  publicErrorJson,
  publicStreamErrorText,
} from '../services/chat/httpHelpers';
import { assertSharedKeyQuota } from '../services/usage/quota';
import { hashPii } from '../utils/pii';
import type { AuthRequest } from '../types/express';

function respondChatError(
  req: AuthRequest,
  res: Response,
  error: unknown,
  public500: string
): void {
  if (isChatError(error)) {
    jsonError(
      res,
      req,
      error.statusCode,
      error.message,
      error.code ? { code: error.code } : {}
    );
    return;
  }
  const message = error instanceof Error ? error.message : String(error);
  logger.error(`${public500}: ${message} requestId=${req.id || '-'}`);
  res.status(500).json(publicErrorJson(req, public500, message));
}

export async function sendMessage(
  req: AuthRequest,
  res: Response,
  _next: NextFunction
): Promise<void> {
  try {
    const { conversationId, message, model, provider, options = {} } = req.body;
    if (!validateChatMessage(message, req, res)) return;
    await assertSharedKeyQuota({ userId: req.userId!, provider });
    const enableWebSearch =
      req.body.enableWebSearch !== undefined
        ? req.body.enableWebSearch
        : options?.enableWebSearch;
    const toolsEnabled =
      req.body.toolsEnabled ?? req.body.tools_enabled ?? options?.toolsEnabled ?? options?.tools_enabled;
    const safeOptions = {
      ...options,
      ...(enableWebSearch !== undefined ? { enableWebSearch: Boolean(enableWebSearch) } : {}),
      ...(toolsEnabled !== undefined ? { toolsEnabled: Boolean(toolsEnabled), tools_enabled: Boolean(toolsEnabled) } : {}),
      enableTools: false,
      requestId: req.id,
    };
    const result = await ChatService.sendMessage({
      userId: req.userId!,
      conversationId,
      message,
      model,
      provider,
      options: safeOptions,
    });
    res.json(result);
  } catch (error: unknown) {
    respondChatError(req, res, error, 'Failed to send message');
  }
}

export async function streamMessage(
  req: AuthRequest,
  res: Response,
  _next: NextFunction
): Promise<void> {
  const signal = bindClientAbortSignal(req, res);
  let stopPing: (() => void) | undefined;
  try {
    const { conversationId, message, model, provider, options = {} } = req.body;
    if (!validateChatMessage(message, req, res)) return;
    await assertSharedKeyQuota({ userId: req.userId!, provider });
    stopPing = beginSseStream(res);
    const enableWebSearch =
      req.body.enableWebSearch !== undefined
        ? req.body.enableWebSearch
        : options?.enableWebSearch;
    const toolsEnabled =
      req.body.toolsEnabled ?? req.body.tools_enabled ?? options?.toolsEnabled ?? options?.tools_enabled;
    const streamOptions = {
      ...(options || {}),
      ...(enableWebSearch !== undefined ? { enableWebSearch: Boolean(enableWebSearch) } : {}),
      ...(toolsEnabled !== undefined ? { toolsEnabled: Boolean(toolsEnabled), tools_enabled: Boolean(toolsEnabled) } : {}),
      tools: undefined,
      enableTools: false,
      requestId: req.id,
    };
    let tokenUsageEmitted = false;
    const result = await ChatService.streamMessage(
      {
        userId: req.userId!,
        conversationId,
        message,
        model,
        provider,
        options: streamOptions,
        signal,
        res: {
          write: (chunk: string) => {
            if (typeof chunk === 'string' && chunk.startsWith('event: token_usage\n')) {
              tokenUsageEmitted = true;
            }
            return res.write(chunk);
          },
        },
      },
      (token: string) => {
        writeSse(res, { type: 'token', token });
      },
      (convId: number, ragStatus?: string) => {
        writeSse(res, {
          type: 'init',
          conversationId: convId,
          ...(ragStatus ? { ragStatus } : {}),
        });
      }
    );
    if (result.tokenUsage && !tokenUsageEmitted) {
      writeSseEvent(res, 'token_usage', result.tokenUsage);
    }
    writeSse(res, {
      type: 'done',
      messageId: result.messageId,
      content: result.content,
      sources: result.sources,
      ...(result.tokenUsage ? { tokenUsage: result.tokenUsage, token_usage: result.tokenUsage } : {}),
      ...(result.ragStatus ? { ragStatus: result.ragStatus } : {}),
      ...(result.toolTrace ? { toolTrace: result.toolTrace } : {}),
      ...(result.status ? { status: result.status } : {}),
    });
    res.end();
  } catch (error: unknown) {
    if (isAbortError(error)) {
      if (!res.writableEnded) res.end();
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Error in streamMessage: ${message} requestId=${req.id || '-'}`);
    if (isChatError(error) && !res.headersSent) {
      jsonError(
        res,
        req,
        error.statusCode,
        error.message,
        error.code ? { code: error.code } : {}
      );
      return;
    }
    if (!res.headersSent) {
      res
        .status(500)
        .json(publicErrorJson(req, 'Failed to stream message', message));
    } else {
      writeSse(res, { type: 'error', error: publicStreamErrorText(message) });
      res.end();
    }
  } finally {
    stopPing?.();
  }
}

export async function getHistory(
  req: AuthRequest,
  res: Response,
  _next: NextFunction
): Promise<void> {
  try {
    const conversationId = parsePositiveIntId(req.params.conversationId);
    if (conversationId == null) {
      jsonError(res, req, 400, 'Invalid conversation ID');
      return;
    }
    const limit = Math.min(parseInt(String(req.query.limit), 10) || 100, 500);
    const offset = Math.max(parseInt(String(req.query.offset), 10) || 0, 0);
    res.json(
      await ChatService.getHistory(req.userId!, conversationId, limit, offset)
    );
  } catch (error: unknown) {
    respondChatError(req, res, error, 'Failed to fetch conversation history');
  }
}

export async function searchMessages(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { q, conversationId } = req.query;
  if (!q || String(q).trim().length < 2) {
    jsonError(res, req, 400, 'Пошуковий запит має бути не менше 2 символів');
    return;
  }
  try {
    logger.info(`GET /chat/search q=${hashPii(String(q))} requestId=${req.id || '-'}`);
    res.json(
      await ChatService.searchMessages(
        req.userId!,
        String(q),
        conversationId !== undefined ? String(conversationId) : undefined
      )
    );
  } catch (error: unknown) {
    if (isChatError(error)) {
      jsonError(res, req, error.statusCode, error.message);
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`GET /chat/search error: ${message} requestId=${req.id || '-'}`);
    jsonError(res, req, 500, 'Помилка пошуку');
  }
}

export async function approveToolAction(
  req: AuthRequest,
  res: Response,
  _next?: NextFunction
): Promise<void> {
  try {
    const userId = req.userId ?? (req as AuthRequest & { user?: { id?: number } }).user?.id;
    if (!userId) {
      jsonError(res, req, 401, 'Unauthorized');
      return;
    }
    const { resolvePendingToolAction } = await import(
      '../services/tools/orchestrator'
    );
    const result = await resolvePendingToolAction(
      String(req.params.id),
      userId,
      'approve'
    );
    res.json(result);
  } catch (error: unknown) {
    respondChatError(req, res, error, 'Failed to approve tool action');
  }
}

export async function rejectToolAction(
  req: AuthRequest,
  res: Response,
  _next?: NextFunction
): Promise<void> {
  try {
    const userId = req.userId ?? (req as AuthRequest & { user?: { id?: number } }).user?.id;
    if (!userId) {
      jsonError(res, req, 401, 'Unauthorized');
      return;
    }
    const { resolvePendingToolAction } = await import(
      '../services/tools/orchestrator'
    );
    const result = await resolvePendingToolAction(
      String(req.params.id),
      userId,
      'reject'
    );
    res.json(result);
  } catch (error: unknown) {
    respondChatError(req, res, error, 'Failed to reject tool action');
  }
}
