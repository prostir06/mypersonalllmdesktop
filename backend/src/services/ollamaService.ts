import axios from 'axios';
import logger from '../logger';
import {
  buildTokenUsage,
  invokeStreamTokenCallback,
} from './providers/shared';
import type { TokenUsage } from './chat/types';
import type { NormalizedToolCall, ProviderMessage } from './providers/types';
import {
  REQUEST_TIMEOUT_MS,
  accumulateToolCalls,
  createIdleWatchdog,
  finishToolCalls,
  linkAbortSignals,
  mapProviderError,
  ProviderTimeoutError,
  streamSilenceMessage,
  withTimeout,
} from './providers/request';
import {
  buildOllamaPayload,
  formatOllamaTokenUsage,
  isAllowlistError,
  resolveOllamaUrl,
  type ProviderOptions,
  type RawOllamaToolCall,
} from './ollama/payload';

export { formatOllamaTokenUsage };

async function sendOllamaMessage(
  messages: ProviderMessage[],
  model = 'llama2',
  options: ProviderOptions = {}
) {
  try {
    const { ollama_host } = options;
    const payload = buildOllamaPayload(messages, model, options, false);

    const apiUrl = await resolveOllamaUrl(ollama_host);
    const signal = options.signal instanceof AbortSignal ? options.signal : undefined;
    const response = await withTimeout(
      (requestSignal) =>
        axios.post(apiUrl, payload, {
          headers: { 'Content-Type': 'application/json' },
          maxRedirects: 0,
          timeout: REQUEST_TIMEOUT_MS,
          signal: requestSignal,
        }),
      { signal }
    );

    const choice = response.data.choices?.[0];
    const rawToolCalls = choice?.message?.tool_calls;
    let toolCalls: NormalizedToolCall[] | undefined;
    if (Array.isArray(rawToolCalls) && rawToolCalls.length > 0) {
      toolCalls = (rawToolCalls as RawOllamaToolCall[])
        .filter((tc: RawOllamaToolCall) => tc.function || tc.type === 'function')
        .map((tc: RawOllamaToolCall) => ({
          id: tc.id || `ollama_call_${Date.now()}`,
          name: tc.function?.name || tc.name || '',
          argumentsJson: typeof tc.function?.arguments === 'string'
            ? tc.function.arguments
            : JSON.stringify(tc.function?.arguments ?? {}),
        }));
    }

    return {
      content: (choice?.message?.content as string) || '',
      usage: response.data.usage,
      tokenUsage: formatOllamaTokenUsage({
        prompt_eval_count: response.data?.prompt_eval_count,
        eval_count: response.data?.eval_count,
        usage: response.data?.usage,
      }, model),
      model: response.data.model as string,
      ...(toolCalls && toolCalls.length > 0 ? { toolCalls } : {}),
    };
  } catch (error: unknown) {
    if (isAllowlistError(error)) throw error;
    const err = error as { response?: { data?: unknown }; message?: string };
    const detail =
      err.response?.data !== undefined
        ? JSON.stringify(err.response.data)
        : err.message;
    mapProviderError(error, 'Failed to communicate with Ollama API', () => {
      logger.error(`Ollama API error: ${detail}`);
    });
  }
}

async function streamOllamaMessage(
  messages: ProviderMessage[],
  model = 'llama2',
  options: ProviderOptions = {},
  onChunk?: (token: string) => void
) {
  const parent = options.signal instanceof AbortSignal ? options.signal : undefined;
  const idleController = new AbortController();
  const linked = linkAbortSignals(parent, idleController.signal);
  let sawByte = false;
  const idle = createIdleWatchdog(() => {
    idleController.abort(new ProviderTimeoutError(streamSilenceMessage(sawByte)));
  });
  try {
    const { ollama_host } = options;
    const payload = buildOllamaPayload(messages, model, options, true);

    const apiUrl = await resolveOllamaUrl(ollama_host);
    const response = await axios.post(apiUrl, payload, {
      headers: { 'Content-Type': 'application/json' },
      responseType: 'stream',
      maxRedirects: 0,
      signal: linked.signal,
    });

    let fullContent = '';
    let tokenUsage: TokenUsage | undefined;
    const toolCallsAcc: Record<number, NormalizedToolCall> = {};

    return await new Promise<{
      content: string;
      tokenUsage?: TokenUsage;
      model: string;
      toolCalls?: NormalizedToolCall[];
    }>((resolve, reject) => {
      let buffer = '';
      let settled = false;
      const finish = () => {
        idle.stop();
        linked.signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        if (settled) return;
        settled = true;
        finish();
        try {
          response.data.destroy?.();
        } catch (destroyErr: unknown) {
          const message =
            destroyErr instanceof Error ? destroyErr.message : String(destroyErr);
          logger.warn(`Failed to destroy Ollama stream on abort: ${message}`);
        }
        if (
          idleController.signal.reason instanceof ProviderTimeoutError &&
          !parent?.aborted
        ) {
          reject(idleController.signal.reason);
          return;
        }
        const err = new Error('Generation stopped by user');
        err.name = 'AbortError';
        reject(err);
      };

      if (linked.signal.aborted) {
        onAbort();
        return;
      }
      linked.signal.addEventListener('abort', onAbort, { once: true });

      response.data.on('data', (chunk: Buffer) => {
        sawByte = true;
        idle.touch();
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ') || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
            const dataStr = (trimmed.startsWith('data: ')
              ? trimmed.replace('data: ', '')
              : trimmed
            ).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (
                parsed.done === true ||
                parsed.prompt_eval_count !== undefined ||
                parsed.eval_count !== undefined ||
                parsed.usage !== undefined
              ) {
                const usage = formatOllamaTokenUsage({
                  prompt_eval_count: parsed.prompt_eval_count,
                  eval_count: parsed.eval_count,
                  usage: parsed.usage,
                }, model);
                if (usage) {
                  tokenUsage = usage;
                }
              }
              const token =
                parsed.choices?.[0]?.delta?.content ||
                parsed.message?.content ||
                '';
              if (token) {
                fullContent += token;
                if (onChunk) {
                  try {
                    invokeStreamTokenCallback(onChunk, token, (msg) => {
                      logger.error(`Ollama onChunk callback error: ${msg}`);
                    });
                  } catch (cbError: unknown) {
                    if (!settled) {
                      settled = true;
                      finish();
                      try {
                        response.data.destroy?.();
                      } catch (destroyErr: unknown) {
                        const message =
                          destroyErr instanceof Error ? destroyErr.message : String(destroyErr);
                        logger.warn(`Failed to destroy Ollama stream on callback error: ${message}`);
                      }
                      reject(cbError);
                    }
                    return;
                  }
                }
              }

              const rawToolCalls = parsed.choices?.[0]?.delta?.tool_calls || parsed.message?.tool_calls;
              accumulateToolCalls(
                toolCallsAcc,
                rawToolCalls,
                (index) => `ollama_call_${Date.now()}_${index}`
              );
            } catch (chunkErr: unknown) {
              logger.warn(
                `Failed to parse Ollama SSE chunk: ${chunkErr instanceof Error ? chunkErr.message : String(chunkErr)}`
              );
            }
          }
        }
      });

      response.data.on('end', () => {
        if (settled) return;
        settled = true;
        finish();
        const toolCalls = finishToolCalls(toolCallsAcc);
        if (!tokenUsage && fullContent) {
          const estPrompt = Math.max(1, Math.round(JSON.stringify(messages).length / 3.5));
          const estComp = Math.max(1, Math.round(fullContent.length / 3.5));
          tokenUsage = buildTokenUsage(estPrompt, estComp, model || 'ollama');
        }
        resolve({
          content: fullContent,
          tokenUsage,
          model,
          ...(toolCalls.length > 0 ? { toolCalls } : {}),
        });
      });

      response.data.on('error', (err: Error) => {
        if (settled) return;
        settled = true;
        finish();
        reject(err);
      });
    });
  } catch (error: unknown) {
    idle.stop();
    if (isAllowlistError(error)) throw error;
    const timeout =
      idleController.signal.reason instanceof ProviderTimeoutError && !parent?.aborted
        ? idleController.signal.reason
        : error;
    mapProviderError(timeout, 'Failed to stream from Ollama API', (detail) => {
      logger.error(`Ollama Stream API error: ${detail}`);
    });
  }
}

export default {
  sendOllamaMessage,
  streamOllamaMessage,
};
