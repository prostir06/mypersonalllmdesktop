import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { type ReactNode, type SetStateAction } from 'react';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useChatStream, handleTokenUsageEvent } from './useChatStream';
import type { Message } from '../types/api';

vi.mock('../services/api', () => ({
  chatAPI: {
    streamMessage: vi.fn(),
    sendMessage: vi.fn(),
  },
}));
vi.mock('react-toastify', () => ({
  toast: {
    info: vi.fn(),
    warn: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { chatAPI } from '../services/api';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function baseArgs() {
  return {
    conversationId: 1,
    onNewMessage: vi.fn(),
    selectedModel: 'gpt-4o',
    selectedProvider: 'openai',
    temperature: 0.7,
    selectedDocIds: [] as Array<string | number>,
    attachedImage: null,
    setAttachedImage: vi.fn(),
  };
}

describe('useChatStream tools and token usage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'requestAnimationFrame',
      (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0)
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('handleTokenUsageEvent parses JSON string and updates last assistant message', () => {
    let messages: Message[] = [
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'hello' },
    ];
    const setMessages = (updater: SetStateAction<Message[]>) => {
      messages = typeof updater === 'function' ? updater(messages) : updater;
    };

    handleTokenUsageEvent(
      'token_usage',
      JSON.stringify({
        promptTokens: 15,
        completionTokens: 35,
        totalTokens: 50,
        estimatedCostUsd: 0.0015,
      }),
      setMessages
    );

    expect(messages[messages.length - 1]).toMatchObject({
      role: 'assistant',
      content: 'hello',
      tokenUsage: {
        promptTokens: 15,
        completionTokens: 35,
        totalTokens: 50,
        estimatedCostUsd: 0.0015,
      },
    });
  });

  it('handleTokenUsageEvent warns on malformed JSON without crashing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let messages: Message[] = [{ role: 'assistant', content: 'hello' }];
    const setMessages = (updater: SetStateAction<Message[]>) => {
      messages = typeof updater === 'function' ? updater(messages) : updater;
    };

    handleTokenUsageEvent('token_usage', '{malformed', setMessages);

    expect(warn).toHaveBeenCalledWith(
      'Failed to parse token_usage event',
      expect.any(Error)
    );
    expect(messages[0].tokenUsage).toBeUndefined();
    warn.mockRestore();
  });

  it('accumulates tool_call and tool_result events into in-flight message tool_trace', async () => {
    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (
        _id,
        _msg,
        _model,
        _provider,
        _opts,
        onToken,
        _onInit,
        _signal,
        _onDone,
        _onTokenUsage,
        toolHandlers
      ) => {
        toolHandlers?.onToolCall?.({
          id: 'call-1',
          name: 'calculate',
          args: { expression: '12 * 4' },
        });
        toolHandlers?.onToolResult?.({
          id: 'call-1',
          name: 'calculate',
          result: 48,
          durationMs: 15,
        });
        onToken('Результат: 48');
      }
    );

    const { result } = renderHook(() => useChatStream(baseArgs()), { wrapper });
    let messages: Message[] = [];
    const setMessages = (updater: SetStateAction<Message[]>) => {
      messages = typeof updater === 'function' ? updater(messages) : updater;
    };

    await act(async () => {
      await result.current.sendMessage('обчисли 12 * 4', setMessages);
    });

    const lastMsg = messages[messages.length - 1];
    expect(lastMsg?.role).toBe('assistant');
    expect(lastMsg?.content).toBe('Результат: 48');
    expect(lastMsg?.tool_trace).toHaveLength(1);
    expect(lastMsg?.tool_trace?.[0]).toMatchObject({
      tool: 'calculate',
      args: { expression: '12 * 4' },
      result: 48,
      durationMs: 15,
      status: 'completed',
    });
  });

  it('attaches tool_confirmation_required proposal to tool_trace with status pending_confirmation', async () => {
    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (
        _id,
        _msg,
        _model,
        _provider,
        _opts,
        onToken,
        _onInit,
        _signal,
        _onDone,
        _onTokenUsage,
        toolHandlers
      ) => {
        toolHandlers?.onToolConfirmationRequired?.({
          actionId: 'act-uuid-1',
          toolName: 'update_settings',
          title: 'Оновлення параметрів моделі',
          summary: 'Зміна температури на 0.2',
          diff: { temperature: { from: 0.7, to: 0.2 } },
          expiresAt: '2026-11-01T16:00:00Z',
        });
        onToken('Будь ласка, підтвердіть зміну налаштувань.');
      }
    );

    const { result } = renderHook(() => useChatStream(baseArgs()), { wrapper });
    let messages: Message[] = [];
    const setMessages = (updater: SetStateAction<Message[]>) => {
      messages = typeof updater === 'function' ? updater(messages) : updater;
    };

    await act(async () => {
      await result.current.sendMessage('зроби температуру 0.2', setMessages);
    });

    const lastMsg = messages[messages.length - 1];
    expect(lastMsg?.role).toBe('assistant');
    expect(lastMsg?.tool_trace).toHaveLength(1);
    expect(lastMsg?.tool_trace?.[0]).toMatchObject({
      tool: 'update_settings',
      pendingActionId: 'act-uuid-1',
      status: 'pending_confirmation',
      requiresConfirmation: true,
      title: 'Оновлення параметрів моделі',
      summary: 'Зміна температури на 0.2',
      diff: { temperature: { from: 0.7, to: 0.2 } },
      expiresAt: '2026-11-01T16:00:00Z',
    });
  });

  it('forwards toolsEnabled and enableWebSearch in streamMessage request options', async () => {
    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (_id, _msg, _model, _provider, _opts, onToken) => {
        onToken('ok');
      }
    );

    const { result } = renderHook(() => useChatStream(baseArgs()), { wrapper });
    let messages: Message[] = [];
    const setMessages = (updater: SetStateAction<Message[]>) => {
      messages = typeof updater === 'function' ? updater(messages) : updater;
    };

    await act(async () => {
      await result.current.sendMessage('hello', setMessages, {
        toolsEnabled: false,
        enableWebSearch: true,
      });
    });

    expect(chatAPI.streamMessage).toHaveBeenCalledTimes(1);
    expect(vi.mocked(chatAPI.streamMessage).mock.calls[0][4]).toMatchObject({
      toolsEnabled: false,
      enableWebSearch: true,
    });
  });
});
