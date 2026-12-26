import { resolveAllowedOrigin } from '../../utils/urlAllowlist';
import { buildTokenUsage } from '../providers/shared';
import type { TokenUsage } from '../chat/types';
import type { ProviderMessage, ToolDefinitionSpec } from '../providers/types';
import { normalizeOptions } from '../providers/request';

const DEFAULT_OLLAMA_API_URL =
  process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/v1/chat/completions';

/** Client may set only these sampling fields — never model/messages/stream. */
const OLLAMA_SAMPLING_KEYS = [
  'temperature',
  'max_tokens',
  'top_p',
  'stop',
  'num_predict',
  'seed',
] as const;

export type ProviderOptions = {
  ollama_host?: string;
  tools?: ToolDefinitionSpec[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stop?: unknown;
  num_predict?: number;
  seed?: number;
  [key: string]: unknown;
};

export type RawOllamaToolCall = {
  id?: string;
  name?: string;
  type?: string;
  function?: { name?: string; arguments?: unknown };
};

export async function resolveOllamaUrl(ollama_host?: string): Promise<string> {
  const raw = ollama_host || DEFAULT_OLLAMA_API_URL;
  const origin = await resolveAllowedOrigin(raw);
  const parsed = new URL(raw);
  return `${origin}${parsed.pathname}${parsed.search}`;
}

export function isAllowlistError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    (error as { statusCode: unknown }).statusCode === 400
  );
}

export function pickOllamaSamplingOptions(
  options: ProviderOptions
): Partial<Record<(typeof OLLAMA_SAMPLING_KEYS)[number], unknown>> {
  const picked: Partial<
    Record<(typeof OLLAMA_SAMPLING_KEYS)[number], unknown>
  > = {};
  for (const key of OLLAMA_SAMPLING_KEYS) {
    if (options[key] !== undefined) {
      picked[key] = options[key];
    }
  }
  return picked;
}

/** Build request body with reserved fields owned by the service. */
export function buildOllamaPayload(
  messages: ProviderMessage[],
  model: string,
  options: ProviderOptions,
  stream = false
): Record<string, unknown> {
  const sampling = pickOllamaSamplingOptions(options);
  const normalized = normalizeOptions(model, sampling);
  const payload: Record<string, unknown> = {
    model,
    messages,
    ...normalized,
    top_p: normalized.top_p ?? 1,
  };

  if (sampling.stop !== undefined) payload.stop = sampling.stop;
  if (sampling.num_predict !== undefined) {
    payload.num_predict = sampling.num_predict;
  }
  if (sampling.seed !== undefined) payload.seed = sampling.seed;
  if (stream) {
    payload.stream = true;
    payload.stream_options = { include_usage: true };
  }

  const rawTools = options.tools;
  if (Array.isArray(rawTools) && rawTools.length > 0) {
    payload.tools = (rawTools as ToolDefinitionSpec[]).map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
  }

  return payload;
}

export function formatOllamaTokenUsage(
  data: {
    prompt_eval_count?: number;
    eval_count?: number;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  } | undefined,
  model = 'ollama'
): TokenUsage | undefined {
  if (!data) return undefined;
  const hasUsage =
    data.prompt_eval_count !== undefined ||
    data.eval_count !== undefined ||
    data.usage !== undefined;
  if (!hasUsage) return undefined;

  const promptTokens = data.prompt_eval_count ?? data.usage?.prompt_tokens ?? 0;
  const completionTokens = data.eval_count ?? data.usage?.completion_tokens ?? 0;
  const totalTokens = data.usage?.total_tokens;

  return buildTokenUsage(promptTokens, completionTokens, model, totalTokens);
}
