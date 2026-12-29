import prisma from '../../config/prisma';
import {
  resolveOpenAiApiKey,
  type PreloadedUserSettings,
} from '../../utils/openaiKeyResolver';
import type { EmbeddingContext } from './types';

const FALLBACK_OLLAMA =
  process.env.OLLAMA_API_URL ||
  'http://127.0.0.1:11434/v1/chat/completions';

const CACHE_TTL_MS = 5_000;
const cache = new Map<number, { ctx: EmbeddingContext; ts: number }>();

async function resolve(
  userId: number,
  preloadedSettings?: PreloadedUserSettings
): Promise<EmbeddingContext> {
  const settings =
    preloadedSettings !== undefined
      ? preloadedSettings
      : await prisma.userSettings.findUnique({
          where: { userId },
          select: {
            defaultProvider: true,
            embeddingProvider: true,
            defaultOllamaHost: true,
          },
        });

  const pref = (settings?.embeddingProvider || 'auto').toLowerCase().trim();
  if (pref === 'fallback' || pref === 'none') {
    return { provider: 'none' };
  }

  const ollamaHost = settings?.defaultOllamaHost || FALLBACK_OLLAMA;
  if (pref === 'ollama') {
    return ollamaHost ? { provider: 'ollama', ollamaHost } : { provider: 'none' };
  }

  const openaiKey =
    preloadedSettings !== undefined
      ? await resolveOpenAiApiKey(userId, preloadedSettings)
      : await resolveOpenAiApiKey(userId);
  if (pref === 'openai') {
    return openaiKey ? { provider: 'openai', openaiKey } : { provider: 'none' };
  }

  // 'auto' (default): prefer OpenAI key if configured; otherwise Ollama when selected as chat provider.
  if (openaiKey) {
    return { provider: 'openai', openaiKey };
  }

  const defaultProvider = settings?.defaultProvider || 'openai';
  if (defaultProvider.toLowerCase() === 'ollama' && ollamaHost) {
    return { provider: 'ollama', ollamaHost };
  }

  return { provider: 'none' };
}

export async function resolveEmbeddingContext(
  userId: number,
  preloadedSettings?: PreloadedUserSettings
): Promise<EmbeddingContext> {
  const now = Date.now();
  const cached = cache.get(userId);
  if (cached && now - cached.ts < CACHE_TTL_MS) {
    return cached.ctx;
  }
  const ctx = await resolve(userId, preloadedSettings);
  cache.set(userId, { ctx, ts: now });
  return ctx;
}

/** Invalidate cache for a user (e.g. after settings update). */
export function invalidateEmbeddingContextCache(userId: number): void {
  cache.delete(userId);
}
