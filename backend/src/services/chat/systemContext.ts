import prisma from '../../config/prisma';
import logger from '../../logger';
import type { PreloadedUserSettings } from '../../utils/openaiKeyResolver';
import type { PackRagOptions } from '../../utils/packRelevantChunks';
import EmbeddingService from '../EmbeddingService';
import { resolveEmbeddingContext } from '../embeddings/resolveEmbeddingContext';
import { buildMemorySystemMessages } from '../conversationMemoryService';
import { buildUserMemorySystemMessages } from '../userMemoryService';
import { buildSystemKnowledgeMessages } from '../systemKnowledge';
import { sanitizeDocumentIds } from './ownership';
import type { ChatMessage, ChatOptions, RagSource, RagStatus } from './types';
import { modelSupportsTools } from '../../utils/modelCapabilities';
import { defaultModelFor } from '../../config/models';
import WebSearchService from '../webSearch';
import {
  buildBudgetedAttachments,
  buildBudgetedRagText,
  pushBudgetedMessage,
  resolveMaxSystemContextChars,
} from './contextBudget';

export { resolveMaxSystemContextChars };

export const ARTIFACT_FORMATTING_INSTRUCTION =
  '📄 ГЕНЕРАЦІЯ ДОКУМЕНТІВ WORD (DOCX АРТЕФАКТИ): Якщо користувач просить створити Word-документ (.docx), договір, офіційний лист, заяву, наказ або структурований звіт для завантаження у Word, оформи повний текст документа в окремому блоці коду ```docx ... ``` (всередині використовуй чистий Markdown: заголовки # / ## / ###, абзаци, марковані або нумеровані списки, таблиці |...|). Такий блок автоматично відкриється в бічній панелі артефактів із попереднім переглядом аркуша A4, можливістю редагування та кнопкою «Завантажити .docx».';

const DOCX_TRIGGER_REGEX =
  /(\bdocx\b|\bword\b|ворд|догов[іо]р|офіційн\w+\s+лист|заяв[ауи]|наказ|шаблон\s+документ|у\s+форматі\s+doc)/i;

export function buildDateTimeMessage(
  timezone = 'Europe/Kyiv',
  now = new Date()
): ChatMessage {
  const safeTimezone =
    typeof timezone === 'string' && timezone.trim()
      ? timezone.trim()
      : 'Europe/Kyiv';
  let localized: string;
  try {
    const formatter = new Intl.DateTimeFormat('uk-UA', {
      timeZone: safeTimezone,
      dateStyle: 'full',
      timeStyle: 'long',
    });
    localized = formatter.format(now);
  } catch (err: unknown) {
    // Fall back to UTC if client passed invalid or unsupported IANA timezone
    const message = err instanceof Error ? err.message : String(err);
    logger.warn(`buildDateTimeMessage: invalid timezone "${safeTimezone}", falling back to UTC: ${message}`);
    localized = now.toUTCString();
  }

  return {
    role: 'system',
    content: `⏰ ПОТОЧНИЙ ЧАС ТА ДАТА:\n- Сьогодні: ${localized}\n- Часовий пояс: ${safeTimezone}\n- ISO 8601: ${now.toISOString()}\nВикористовуй ці актуальні дані як абсолютний факт для будь-яких запитань про сьогодні, поточний день тижня, число, місяць, рік чи події.`,
  };
}

async function settled<T>(label: string, task: Promise<T>, fallback: T): Promise<T> {
  try {
    return await task;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn(`${label}: ${message}`);
    return fallback;
  }
}

async function fetchRawRagChunks(
  userId: number,
  options: ChatOptions,
  userMessage: string,
  documentIds: number[],
  ragMaxChars: number,
  preloadedSettings?: PreloadedUserSettings
): Promise<{
  chunks: Array<{ content: string; filename: string; similarity?: number }>;
  searchMethod: string;
}> {
  let queryEmbedding: number[] | null = null;
  const embedCtx =
    preloadedSettings !== undefined
      ? await resolveEmbeddingContext(userId, preloadedSettings)
      : await resolveEmbeddingContext(userId);
  if (userMessage && EmbeddingService.isAvailable(embedCtx)) {
    queryEmbedding = await EmbeddingService.generateEmbedding(userMessage, embedCtx);
  }

  const activeProvider =
    queryEmbedding && embedCtx.provider !== 'none' ? embedCtx.provider : null;
  const trimmed = userMessage.trim();
  const packOptions: PackRagOptions = {
    ...(typeof options.requestId === 'string' ? { requestId: options.requestId } : {}),
    ...(ragMaxChars < 6000 ? { maxChars: ragMaxChars } : {}),
  };
  const relevantChunks = await EmbeddingService.findRelevantChunks(
    queryEmbedding,
    userId,
    documentIds,
    5,
    packOptions,
    activeProvider,
    trimmed
  );
  const searchMethod =
    queryEmbedding && trimmed
      ? `hybrid (${activeProvider})`
      : queryEmbedding
        ? `векторний пошук (${activeProvider})`
        : trimmed
          ? 'keyword (FTS)'
          : 'fallback';
  return { chunks: relevantChunks, searchMethod };
}

async function loadWebContext(
  userMessage: string
): Promise<{ messages: ChatMessage[]; sources: RagSource[] }> {
  const trimmed = userMessage.trim();
  if (!trimmed) return { messages: [], sources: [] };
  const { items } = await WebSearchService.searchWeb(trimmed, { maxResults: 5 });
  if (items.length === 0) return { messages: [], sources: [] };
  const block = WebSearchService.formatUntrustedWebResultsBlock(items);
  return {
    messages: block ? [{ role: 'system', content: block }] : [],
    sources: WebSearchService.toWebRagSources(items),
  };
}

export async function buildSystemContext(
  userId: number,
  options: ChatOptions = {},
  userMessage = '',
  conversationId?: number,
  preloadedSettings?: PreloadedUserSettings
): Promise<{
  messages: ChatMessage[];
  sources: RagSource[];
  ragStatus: RagStatus;
}> {
  const systemMessages: ChatMessage[] = [];
  const sources: RagSource[] = [];
  let remaining = resolveMaxSystemContextChars();

  if (options.includeDateTime === true) {
    remaining -= pushBudgetedMessage(
      systemMessages,
      buildDateTimeMessage(
        typeof options.timezone === 'string' ? options.timezone : undefined
      ),
      remaining
    );
  }

  const documentIds = sanitizeDocumentIds(options.documentIds);
  const ragEnabled = Boolean(options.ragEnabled || documentIds.length > 0);
  const enableWebSearch = Boolean(
    options.enableWebSearch || (options as { enable_web_search?: boolean }).enable_web_search
  );
  const activeProvider = options.activeProvider || 'openai';
  const activeModel = options.activeModel || defaultModelFor(activeProvider);
  const toolsFlag = options as { toolsEnabled?: boolean; tools_enabled?: boolean };
  const toolsEnabled = Boolean(toolsFlag.toolsEnabled ?? toolsFlag.tools_enabled);
  const supportsTools = modelSupportsTools(activeModel, activeProvider);
  const webInline =
    enableWebSearch && activeProvider !== 'gemini' && (!toolsEnabled || !supportsTools);
  const conversationReady =
    typeof conversationId === 'number' && Number.isInteger(conversationId);

  const [knowledgeMessages, settingsResult, pinnedResult, userMemoryMessages, memoryMessages, web] =
    await Promise.all([
      settled(
        'System knowledge preamble skipped',
        buildSystemKnowledgeMessages(userId, userMessage, options),
        [] as ChatMessage[]
      ),
      preloadedSettings !== undefined
        ? Promise.resolve(preloadedSettings)
        : settled(
            'System prompt load skipped',
            prisma.userSettings.findUnique({
              where: { userId },
              select: { systemPrompt: true },
            }),
            null
          ),
      settled(
        'Pinned prompts load skipped',
        prisma.userPrompt.findMany({
          where: { userId, isPinned: true },
          orderBy: { createdAt: 'desc' },
          select: { prompt: true },
        }),
        [] as Array<{ prompt: string }>
      ),
      settled(
        'User memory load skipped',
        buildUserMemorySystemMessages(userId),
        [] as ChatMessage[]
      ),
      conversationReady
        ? settled(
            'Conversation memory load skipped',
            buildMemorySystemMessages(conversationId),
            [] as ChatMessage[]
          )
        : Promise.resolve([] as ChatMessage[]),
      webInline
        ? settled('Web search pre-search error', loadWebContext(userMessage), {
            messages: [] as ChatMessage[],
            sources: [] as RagSource[],
          })
        : Promise.resolve({ messages: [] as ChatMessage[], sources: [] as RagSource[] }),
    ]);

  for (const msg of knowledgeMessages) {
    remaining -= pushBudgetedMessage(systemMessages, msg, remaining);
  }
  if (DOCX_TRIGGER_REGEX.test(userMessage)) {
    remaining -= pushBudgetedMessage(
      systemMessages,
      { role: 'system', content: ARTIFACT_FORMATTING_INSTRUCTION },
      remaining
    );
  }
  if (settingsResult?.systemPrompt) {
    remaining -= pushBudgetedMessage(
      systemMessages,
      { role: 'system', content: settingsResult.systemPrompt },
      remaining
    );
  }
  if (pinnedResult.length > 0) {
    const pinnedBlock = pinnedResult.map((p) => p.prompt).join('\n\n---\n\n');
    remaining -= pushBudgetedMessage(
      systemMessages,
      {
        role: 'system',
        content: `📌 ЗАКРІПЛЕНІ ІНСТРУКЦІЇ:\n\n${pinnedBlock}`,
      },
      remaining
    );
  }
  for (const msg of [...userMemoryMessages, ...memoryMessages]) {
    remaining -= pushBudgetedMessage(systemMessages, msg, remaining);
  }

  let ragStatus: RagStatus = ragEnabled ? 'empty' : 'skipped';
  const ragMaxChars = Math.min(6000, Math.max(0, remaining));
  if (ragEnabled && ragMaxChars > 0) {
    try {
      const { chunks: relevantChunks, searchMethod } = await fetchRawRagChunks(
        userId,
        options,
        userMessage,
        documentIds,
        ragMaxChars,
        preloadedSettings
      );
      if (relevantChunks.length > 0) {
        const built = buildBudgetedRagText(relevantChunks, searchMethod, remaining);
        if (built.text) {
          ragStatus = 'ok';
          sources.push(...built.sources);
          remaining -= pushBudgetedMessage(
            systemMessages,
            { role: 'system', content: built.text },
            remaining
          );
          logger.info(
            `RAG: Added ${built.sources.length} relevant chunks via ${searchMethod} for user ${userId}`
          );
        }
      }
    } catch (ragErr: unknown) {
      ragStatus = 'error';
      const message = ragErr instanceof Error ? ragErr.message : String(ragErr);
      logger.warn(`RAG context fetch error: ${message}`);
    }
  }

  if (web.messages.length > 0 && remaining > 0) {
    let addedWeb = false;
    for (const msg of web.messages) {
      const used = pushBudgetedMessage(systemMessages, msg, remaining);
      if (used > 0) {
        remaining -= used;
        addedWeb = true;
      }
    }
    if (addedWeb) {
      sources.push(...web.sources);
    }
  }

  const attachments = Array.isArray(options.attachments)
    ? options.attachments.filter(
        (a) =>
          a &&
          typeof a.filename === 'string' &&
          typeof a.content === 'string' &&
          a.content.trim()
      )
    : [];
  if (attachments.length > 0 && remaining > 0) {
    const content = buildBudgetedAttachments(attachments, remaining);
    if (content) {
      pushBudgetedMessage(systemMessages, { role: 'system', content }, remaining);
    }
  }

  return { messages: systemMessages, sources, ragStatus };
}
