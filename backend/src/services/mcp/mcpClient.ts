/**
 * Minimal zero-dependency MCP Streamable HTTP (JSON-RPC 2.0) client.
 * Supports both application/json and text/event-stream responses.
 */
import logger from '../../logger';

export const MCP_TIMEOUT_MS = 15_000;
export const MAX_MCP_RESPONSE_BYTES = 1_048_576; // 1 MB
const MCP_SESSION_CLOSE_TIMEOUT_MS = 2_000;
const MCP_PROTOCOL_VERSION = '2025-03-26';

export interface McpToolSpec {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    [key: string]: unknown;
  };
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: string | number | null;
  result?: Record<string, unknown>;
  error?: { code?: number; message?: string; data?: unknown };
}

function combineSignals(
  externalSignal: AbortSignal | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`MCP request timed out after ${timeoutMs}ms`)), timeoutMs);

  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

export async function readBoundedText(
  res: Response,
  maxBytes = MAX_MCP_RESPONSE_BYTES
): Promise<string> {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('MCP response exceeded maximum allowed size');
    }
    return text;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          throw new Error('MCP response exceeded maximum allowed size');
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

export async function parseMcpJsonRpcResponse(res: Response): Promise<JsonRpcResponse> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const text = await readBoundedText(res, MAX_MCP_RESPONSE_BYTES);

  if (!res.ok) {
    throw new Error(`MCP server returned HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  if (!text.trim()) {
    return {};
  }

  if (contentType.includes('text/event-stream')) {
    let lastPayload: JsonRpcResponse | null = null;
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const dataStr = trimmed.slice(5).trim();
      if (!dataStr || dataStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(dataStr) as JsonRpcResponse;
        if (parsed && typeof parsed === 'object') {
          lastPayload = parsed;
        }
      } catch {
        // Ignore non-JSON SSE keepalive/comment frames
      }
    }
    if (!lastPayload) {
      throw new Error('MCP SSE response did not contain a JSON-RPC payload');
    }
    return lastPayload;
  }

  return JSON.parse(text) as JsonRpcResponse;
}

async function sendRpc(
  url: string,
  method: string,
  params: Record<string, unknown> | undefined,
  headers: Record<string, string>,
  sessionId: string | undefined,
  id: number | null,
  signal: AbortSignal
): Promise<{ payload: JsonRpcResponse; sessionId?: string }> {
  const reqHeaders: Record<string, string> = {
    ...headers,
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (sessionId) {
    reqHeaders['Mcp-Session-Id'] = sessionId;
  }

  const body: Record<string, unknown> = {
    jsonrpc: '2.0',
    method,
    ...(params !== undefined ? { params } : {}),
  };
  if (id !== null) {
    body.id = id;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: reqHeaders,
    body: JSON.stringify(body),
    signal,
    redirect: 'error',
  });

  const nextSessionId = res.headers.get('mcp-session-id') || sessionId;
  if (id === null) {
    // Notification: consume body quietly if present
    await res.text().catch(() => '');
    return { payload: {}, sessionId: nextSessionId };
  }

  const payload = await parseMcpJsonRpcResponse(res);
  if (payload.error) {
    throw new Error(payload.error.message || `MCP JSON-RPC error (${payload.error.code ?? 'unknown'})`);
  }
  return { payload, sessionId: nextSessionId };
}

async function initializeSession(
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal
): Promise<string | undefined> {
  const initRes = await sendRpc(
    url,
    'initialize',
    {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'llm-assistant-studio', version: '25.0' },
    },
    headers,
    undefined,
    1,
    signal
  );

  // Best-effort initialized notification per MCP spec
  try {
    await sendRpc(url, 'notifications/initialized', undefined, headers, initRes.sessionId, null, signal);
  } catch (err: unknown) {
    logger.debug(`MCP notifications/initialized ignored: ${err instanceof Error ? err.message : String(err)}`);
  }

  return initRes.sessionId;
}

async function closeSession(
  url: string,
  headers: Record<string, string>,
  sessionId: string | undefined
): Promise<void> {
  if (!sessionId) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MCP_SESSION_CLOSE_TIMEOUT_MS);
  try {
    await fetch(url, {
      method: 'DELETE',
      headers: {
        ...headers,
        'Mcp-Session-Id': sessionId,
      },
      signal: controller.signal,
      redirect: 'error',
    });
  } catch (err: unknown) {
    logger.debug(`MCP session close ignored: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function listMcpTools(
  url: string,
  headers: Record<string, string> = {},
  externalSignal?: AbortSignal
): Promise<McpToolSpec[]> {
  const { signal, cleanup } = combineSignals(externalSignal, MCP_TIMEOUT_MS);
  let sessionId: string | undefined;
  try {
    sessionId = await initializeSession(url, headers, signal);
    const { payload, sessionId: nextSessionId } = await sendRpc(
      url,
      'tools/list',
      {},
      headers,
      sessionId,
      2,
      signal
    );
    sessionId = nextSessionId || sessionId;
    const rawTools = Array.isArray(payload.result?.tools) ? payload.result.tools : [];
    return rawTools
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
            ? (item.annotations as { readOnlyHint?: boolean; [key: string]: unknown })
            : undefined,
      }));
  } finally {
    await closeSession(url, headers, sessionId);
    cleanup();
  }
}

export async function callMcpTool(
  url: string,
  toolName: string,
  args: Record<string, unknown>,
  headers: Record<string, string> = {},
  externalSignal?: AbortSignal
): Promise<unknown> {
  const { signal, cleanup } = combineSignals(externalSignal, MCP_TIMEOUT_MS);
  let sessionId: string | undefined;
  try {
    sessionId = await initializeSession(url, headers, signal);
    const { payload, sessionId: nextSessionId } = await sendRpc(
      url,
      'tools/call',
      { name: toolName, arguments: args },
      headers,
      sessionId,
      2,
      signal
    );
    sessionId = nextSessionId || sessionId;

    const result = payload.result || {};
    const contentBlocks = Array.isArray(result.content) ? result.content : [];
    const textParts = contentBlocks
      .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
      .map((b) => (typeof b.text === 'string' ? b.text : JSON.stringify(b)))
      .filter(Boolean);

    if (result.isError === true) {
      throw new Error(textParts.join('\n') || `MCP tool "${toolName}" reported an error`);
    }

    if (result.structuredContent !== undefined) {
      return result.structuredContent;
    }
    if (textParts.length === 1) {
      return textParts[0];
    }
    if (textParts.length > 1) {
      return textParts.join('\n');
    }
    return result;
  } finally {
    await closeSession(url, headers, sessionId);
    cleanup();
  }
}
