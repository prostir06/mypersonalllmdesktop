import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { queryKeys } from './queryKeys';
import { chatAPI } from '../services/api';

vi.mock('../services/api', () => ({
  chatAPI: {
    streamMessage: vi.fn(),
    sendMessage: vi.fn(),
    getHistory: vi.fn(),
  },
}));
vi.mock('react-toastify', () => ({
  toast: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { useChatStream } from './useChatStream';
import { useConversationHistory } from './useConversationHistory';

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useChatStream first turn', () => {
  it('stores the first turn under the conversation id from init', async () => {
    const client = new QueryClient();
    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (
        _cid: unknown,
        _text: unknown,
        _model: unknown,
        _provider: unknown,
        _opts: unknown,
        onToken: (t: string) => void,
        onInit: (id: number) => void
      ) => {
        onInit(42);
        onToken('Привіт');
      }
    );
    const { result } = renderHook(
      () =>
        useChatStream({
          conversationId: null,
          selectedModel: 'gpt-4o-mini',
          selectedProvider: 'openai',
          temperature: 0.7,
          maxTokens: 1024,
          selectedDocIds: [],
          attachedImage: null,
          setAttachedImage: () => {},
        }),
      { wrapper: wrapperFor(client) }
    );
    const setMessages = vi.fn();
    await act(async () => {
      await result.current.sendMessage('Перше', setMessages);
    });
    const cached = client.getQueryData(queryKeys.history(42)) as {
      role: string;
      content: string;
    }[];
    expect(cached?.map((m) => m.role)).toEqual(['user', 'assistant']);
    expect(cached?.[1].content).toContain('Привіт');
  });

  it('does not abort the active stream when conversationId transitions from null to init.conversationId', async () => {
    const client = new QueryClient();
    let capturedSignal: AbortSignal | undefined;
    const rerenderRef: { current?: (cid: number) => void } = {};

    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (
        _cid: unknown,
        _text: unknown,
        _model: unknown,
        _provider: unknown,
        _opts: unknown,
        onToken: (t: string) => void,
        onInit: (id: number) => void,
        signal?: AbortSignal
      ) => {
        capturedSignal = signal;
        onInit(99);
        rerenderRef.current?.(99);
        await Promise.resolve();
        onToken('Відповідь без переривання');
      }
    );

    const { result, rerender } = renderHook(
      ({ cid }: { cid: number | null }) =>
        useChatStream({
          conversationId: cid,
          onNewMessage: (id) => rerenderRef.current?.(Number(id)),
          selectedModel: 'gpt-4o-mini',
          selectedProvider: 'openai',
          temperature: 0.7,
          maxTokens: 1024,
          selectedDocIds: [],
          attachedImage: null,
          setAttachedImage: () => {},
        }),
      {
        initialProps: { cid: null as number | null },
        wrapper: wrapperFor(client),
      }
    );

    rerenderRef.current = (cid: number) => {
      rerender({ cid });
    };

    const setMessages = vi.fn();
    await act(async () => {
      await result.current.sendMessage('Перше повідомлення', setMessages);
    });

    expect(capturedSignal?.aborted).toBe(false);
    const cached = client.getQueryData(queryKeys.history(99)) as {
      role: string;
      content: string;
    }[];
    expect(cached?.[1]?.content).toContain('Відповідь без переривання');
  });

  it('preserves user and partial assistant messages in history cache when first-turn stream is aborted', async () => {
    const client = new QueryClient();
    const rerenderRef: { current?: (cid: number) => void } = {};
    vi.mocked(chatAPI.getHistory).mockResolvedValue({
      data: { messages: [] },
    } as never);

    vi.mocked(chatAPI.streamMessage).mockImplementation(
      async (
        _cid: unknown,
        _text: unknown,
        _model: unknown,
        _provider: unknown,
        _opts: unknown,
        onToken: (t: string) => void,
        onInit: (id: number) => void,
        signal?: AbortSignal
      ) => {
        onInit(77);
        onToken('Часткова відповідь');
        await new Promise<never>((_resolve, reject) => {
          if (signal?.aborted) {
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true }
          );
        });
      }
    );

    const { result, rerender } = renderHook(
      ({ cid }: { cid: number | null }) => ({
        stream: useChatStream({
          conversationId: cid,
          onNewMessage: (id) => {
            if (id != null) rerenderRef.current?.(Number(id));
          },
          selectedModel: 'gpt-4o-mini',
          selectedProvider: 'openai',
          temperature: 0.7,
          maxTokens: 1024,
          selectedDocIds: [],
          attachedImage: null,
          setAttachedImage: () => {},
        }),
        history: useConversationHistory(cid),
      }),
      {
        initialProps: { cid: null as number | null },
        wrapper: wrapperFor(client),
      }
    );

    rerenderRef.current = (cid: number) => {
      rerender({ cid });
    };

    await act(async () => {
      const pending = result.current.stream.sendMessage(
        'E2E stop probe',
        result.current.history.setMessages
      );
      await Promise.resolve();
      result.current.stream.stopStreaming();
      await pending;
    });

    expect(result.current.history.messages.map((m) => m.role)).toEqual([
      'user',
      'assistant',
    ]);
    expect(result.current.history.messages[0]?.content).toBe('E2E stop probe');
    expect(result.current.history.messages[1]?.content).toBe('Часткова відповідь');
  });
});
