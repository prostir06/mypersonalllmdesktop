import prisma from '../../config/prisma';
import logger from '../../logger';
import { buildMessageFtsQuery } from '../../utils/messageFts';
import { parsePositiveIntId } from '../../utils/parseId';
import { ChatError } from './types';

type FtsRow = {
  id: number;
  role: string;
  content: string;
  created_at: Date;
  conversation_id: number;
  conversation_title: string | null;
};

function parseConversationId(conversationId?: number | string): number | null {
  if (conversationId === undefined || conversationId === '') {
    return null;
  }

  const parsed = parsePositiveIntId(conversationId);
  if (parsed == null) {
    throw new ChatError(400, 'Invalid conversationId');
  }
  return parsed;
}

export async function searchMessages(
  userId: number,
  q: string,
  conversationId?: number | string
) {
  const trimmed = q.trim();
  const cid = parseConversationId(conversationId);

  try {
    const rows = await prisma.$queryRaw<FtsRow[]>(
      buildMessageFtsQuery(userId, trimmed, cid)
    );

    const messageResults = rows.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      created_at: m.created_at,
      conversation_id: m.conversation_id,
      conversation_title: m.conversation_title,
    }));

    // If global search, also match conversation titles
    let convResults: Array<{
      id: string | number;
      role: string;
      content: string;
      created_at: Date;
      conversation_id: number;
      conversation_title: string | null;
    }> = [];

    if (cid == null && typeof (prisma.conversation as { findMany?: unknown } | undefined)?.findMany === 'function') {
      try {
        const matchingConvs = await prisma.conversation.findMany({
          where: {
            userId,
            title: { contains: trimmed, mode: 'insensitive' },
          },
          select: {
            id: true,
            title: true,
            createdAt: true,
            updatedAt: true,
          },
          take: 20,
        });

        convResults = matchingConvs
          .filter((c) => !rows.some((r) => r.conversation_id === c.id))
          .map((c) => ({
            id: `conv-${c.id}`,
            role: 'conversation',
            content: `Розмова: ${c.title || 'Нова розмова'}`,
            created_at: c.updatedAt,
            conversation_id: c.id,
            conversation_title: c.title,
          }));
      } catch (err: unknown) {
        // Fall back gracefully if title search is unsupported in mock or fails
        const message = err instanceof Error ? err.message : String(err);
        logger.warn(`Conversation title search failed in searchMessages: ${message}`);
      }
    }

    const combined = [...convResults, ...messageResults];

    return {
      results: combined,
      total: combined.length,
    };
  } catch (err: unknown) {
    if (err instanceof ChatError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    logger.error(`searchMessages failed for user ${userId}: ${message}`);
    throw err;
  }
}
