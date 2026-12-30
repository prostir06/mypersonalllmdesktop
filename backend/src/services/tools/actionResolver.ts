import type { Prisma } from '../../generated/prisma/client';
import prisma from '../../config/prisma';
import logger from '../../logger';
import { ChatError } from '../chat/types';
import toolRegistry from './registry';
import { resolveMcpToolByName } from '../mcp/mcpToolAdapter';
import { summarizeToolPayload, TOOL_TIMEOUT_MS } from './toolExecutor';
import {
  ToolValidationError,
  type ToolExecutionContext,
  type ToolTraceEntry,
} from './types';

async function markActionFailed(
  actionId: string,
  messageId: number,
  errorMessage: string
): Promise<void> {
  // Вторинне оновлення статусу не повинно маскувати первинну помилку виконання
  try {
    await prisma.pendingToolAction.update({
      where: { id: actionId },
      data: { status: 'failed', resolvedAt: new Date() },
    });
  } catch (markErr: unknown) {
    const markMsg = markErr instanceof Error ? markErr.message : String(markErr);
    logger.error(`Failed to mark pending action ${actionId} as failed: ${markMsg}`);
  }

  try {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      select: { id: true, toolTrace: true },
    });
    if (message && Array.isArray(message.toolTrace)) {
      const trace = message.toolTrace as unknown as ToolTraceEntry[];
      const updatedTrace = trace.map((entry) =>
        entry.pendingActionId === actionId
          ? { ...entry, status: 'failed' as const, error: errorMessage }
          : entry
      );
      await prisma.message.update({
        where: { id: message.id },
        data: { toolTrace: updatedTrace as unknown as Prisma.InputJsonValue },
      });
    }
  } catch (traceErr: unknown) {
    const traceMsg = traceErr instanceof Error ? traceErr.message : String(traceErr);
    logger.error(`Failed to update toolTrace for failed action ${actionId}: ${traceMsg}`);
  }
}

async function claimPending(actionId: string): Promise<void> {
  const updated = await prisma.pendingToolAction.updateMany({
    where: { id: actionId, status: 'pending' },
    data: { status: 'executing' },
  });
  if (updated.count === 0) {
    const current = await prisma.pendingToolAction.findUnique({
      where: { id: actionId },
    });
    if (!current) throw new ChatError(404, 'Pending action not found');
    throw new ChatError(409, `Action is already ${current.status}`);
  }
}

export async function resolvePendingToolAction(
  actionId: string,
  userId: number,
  decision: 'approve' | 'reject'
) {
  const action = await prisma.pendingToolAction.findUnique({
    where: { id: actionId },
  });

  if (!action) {
    throw new ChatError(404, 'Pending action not found');
  }

  if (action.userId !== userId) {
    throw new ChatError(403, 'Forbidden: you do not own this pending action');
  }

  if (action.status !== 'pending') {
    throw new ChatError(409, `Action is already ${action.status}`);
  }

  if (new Date(action.expiresAt) < new Date()) {
    await prisma.pendingToolAction.update({
      where: { id: actionId },
      data: { status: 'expired' },
    });
    throw new ChatError(410, 'Pending action has expired');
  }

  await claimPending(actionId);

  if (decision === 'reject') {
    await prisma.pendingToolAction.update({
      where: { id: actionId },
      data: {
        status: 'rejected',
        resolvedAt: new Date(),
      },
    });

    const message = await prisma.message.findUnique({
      where: { id: action.messageId },
      select: { id: true, toolTrace: true },
    });
    if (message && Array.isArray(message.toolTrace)) {
      const trace = message.toolTrace as unknown as ToolTraceEntry[];
      const updatedTrace = trace.map((entry) => {
        if (entry.pendingActionId === actionId) {
          return { ...entry, status: 'rejected' as const };
        }
        return entry;
      });
      await prisma.message.update({
        where: { id: message.id },
        data: { toolTrace: updatedTrace as unknown as Prisma.InputJsonValue },
      });
    }

    return { success: true, status: 'rejected' };
  }

  // decision === 'approve'
  const tool =
    toolRegistry.get(action.toolName) ??
    (action.toolName.startsWith('mcp__')
      ? await resolveMcpToolByName(action.userId, action.toolName)
      : undefined);
  if (!tool) {
    const notFoundMsg = `Tool "${action.toolName}" not found in registry`;
    await markActionFailed(actionId, action.messageId, notFoundMsg);
    throw new ChatError(404, notFoundMsg);
  }

  const ctx: ToolExecutionContext = {
    userId: action.userId,
    conversationId: action.conversationId,
  };
  let args: Record<string, unknown>;
  try {
    args = typeof action.toolArgs === 'string'
      ? (JSON.parse(action.toolArgs) as Record<string, unknown>)
      : ((action.toolArgs as Record<string, unknown>) || {});
  } catch (parseErr: unknown) {
    logger.error(
      `Malformed pending tool action arguments for action ${actionId}: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`
    );
    await markActionFailed(actionId, action.messageId, 'Invalid tool arguments format');
    throw new ChatError(400, 'Invalid tool arguments format', { cause: parseErr });
  }

  let result: unknown;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error(`Tool execution timed out after ${TOOL_TIMEOUT_MS}ms`)),
        TOOL_TIMEOUT_MS
      );
    });
    result = await Promise.race([
      Promise.resolve().then(() => tool.execute(args, ctx)),
      timeoutPromise,
    ]);
  } catch (execErr: unknown) {
    const execMsg = execErr instanceof Error ? execErr.message : String(execErr);
    logger.error(`Failed to execute approved tool "${action.toolName}": ${execMsg}`);
    await markActionFailed(actionId, action.messageId, execMsg);
    if (execErr instanceof ChatError || execErr instanceof ToolValidationError) {
      throw execErr;
    }
    throw new ChatError(
      500,
      `Tool execution failed: ${execMsg}`,
      { cause: execErr }
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  const resultSummary = typeof result === 'string' ? result : JSON.stringify(result);

  await prisma.pendingToolAction.update({
    where: { id: actionId },
    data: {
      status: 'approved',
      resolvedAt: new Date(),
      resultSummary,
    },
  });

  const message = await prisma.message.findUnique({
    where: { id: action.messageId },
    select: { id: true, toolTrace: true },
  });
  if (message && Array.isArray(message.toolTrace)) {
    const trace = message.toolTrace as unknown as ToolTraceEntry[];
    const summarizedResult = summarizeToolPayload(result);
    const updatedTrace = trace.map((entry) => {
      if (entry.pendingActionId === actionId) {
        return { ...entry, status: 'completed' as const, result: summarizedResult };
      }
      return entry;
    });
    await prisma.message.update({
      where: { id: message.id },
      data: { toolTrace: updatedTrace as unknown as Prisma.InputJsonValue },
    });
  }

  const updatedMessage = await prisma.message.findUnique({
    where: { id: action.messageId },
  });

  return { success: true, status: 'approved', result, resultSummary, updatedMessage };
}
