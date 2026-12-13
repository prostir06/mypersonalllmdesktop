import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccessToken, getAccessToken } from './authToken';

const mocks = vi.hoisted(() => {
  const apiInstance = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };

  return {
    apiInstance,
    axiosCreate: vi.fn(() => apiInstance),
    axiosPost: vi.fn(),
    toastWarn: vi.fn(),
  };
});

vi.mock('axios', () => ({
  default: {
    create: mocks.axiosCreate,
    post: mocks.axiosPost,
  },
}));

vi.mock('react-toastify', () => ({
  toast: {
    warn: mocks.toastWarn,
  },
}));

import { chatAPI } from './api';
import { refreshAccessToken, resetAuthRefreshState } from './api/authRefresh';

describe('chatAPI.streamMessage edge cases', () => {
  beforeEach(() => {
    mocks.apiInstance.get.mockClear();
    mocks.apiInstance.post.mockClear();
    mocks.apiInstance.put.mockClear();
    mocks.apiInstance.patch.mockClear();
    mocks.apiInstance.delete.mockClear();
    mocks.axiosPost.mockClear();
    mocks.toastWarn.mockClear();
    resetAuthRefreshState();
    setAccessToken(null);
  });

  const callStream = (
    signal?: AbortSignal,
    onToken = vi.fn(),
    onInit = vi.fn(),
    onDone?: Parameters<typeof chatAPI.streamMessage>[8]
  ) =>
    chatAPI.streamMessage(
      5,
      'Hello',
      'gpt-4o-mini',
      'openai',
      undefined,
      onToken,
      onInit,
      signal,
      onDone
    );

  it('throws a session message when stream refresh fails after 401', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setAccessToken('stale-token');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 }))
    );
    mocks.axiosPost.mockRejectedValue(new Error('refresh cookie missing'));

    await expect(callStream()).rejects.toMatchObject({
      name: 'SessionExpiredError',
      message: expect.stringContaining('Сесія закінчилася'),
    });

    expect(warn).toHaveBeenCalledWith(
      'Stream session refresh failed:',
      expect.any(Error)
    );
    expect(getAccessToken()).toBeNull();
    warn.mockRestore();
  });

  it('streamMessage waits for pending refresh and flushes UTF-8 and trailing SSE line without newline', async () => {
    let resolveRefresh!: (v: unknown) => void;
    mocks.axiosPost.mockReturnValue(
      new Promise((r) => {
        resolveRefresh = r;
      })
    );

    const onToken = vi.fn();
    const onDone = vi.fn();
    const emojiBytes = new TextEncoder().encode(
      'data: {"type":"token","token":"😀"}\n' +
        'data: {"type":"done","messageId":10,"content":"😀"}'
    );
    const splitAt = emojiBytes.indexOf(0xf0) + 2;
    const chunk1 = emojiBytes.slice(0, splitAt);
    const chunk2 = emojiBytes.slice(splitAt);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(chunk1);
            controller.enqueue(chunk2);
            controller.close();
          },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const pendingRefresh = refreshAccessToken();
    const streamPromise = callStream(undefined, onToken, vi.fn(), onDone);

    expect(fetchMock).not.toHaveBeenCalled();

    resolveRefresh({ data: { token: 'fresh-jwt' } });
    await pendingRefresh;
    await streamPromise;

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/chat/stream'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer fresh-jwt',
        }),
      })
    );
    expect(onToken).toHaveBeenCalledWith('😀');
    expect(onDone).toHaveBeenCalledWith(
      expect.objectContaining({
        messageId: 10,
        content: '😀',
      })
    );
  });

  it('rethrows AbortError instead of SessionExpiredError when aborted during 401 retry fetch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const controller = new AbortController();
    mocks.axiosPost.mockResolvedValue({ data: { token: 'refreshed-jwt' } });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockImplementationOnce(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            const sig = init?.signal;
            const onAbort = () =>
              reject(new DOMException('Aborted', 'AbortError'));
            if (sig?.aborted) onAbort();
            else sig?.addEventListener('abort', onAbort, { once: true });
          })
      );
    vi.stubGlobal('fetch', fetchMock);

    const streamPromise = callStream(controller.signal);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    controller.abort();

    await expect(streamPromise).rejects.toMatchObject({ name: 'AbortError' });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('rethrows network error from post-refresh retry fetch instead of SessionExpiredError', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.axiosPost.mockResolvedValue({ data: { token: 'refreshed-jwt' } });
    const networkErr = new TypeError('Failed to fetch');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockRejectedValueOnce(networkErr);
    vi.stubGlobal('fetch', fetchMock);

    await expect(callStream()).rejects.toBe(networkErr);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('surfaces HTTP error body from failed stream response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Rate limited' }), { status: 429 })
      )
    );

    await expect(
      chatAPI.streamMessage(
        5,
        'Hello',
        'gpt-4o-mini',
        'openai',
        undefined,
        vi.fn(),
        vi.fn()
      )
    ).rejects.toThrow('Rate limited');
  });
});
