import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const toastWarn = vi.fn();
let currentToken: string | null = null;
const tokenListeners = new Set<(token: string | null) => void>();
const setAccessToken = vi.fn((token: string | null) => {
  currentToken = token;
  for (const listener of tokenListeners) {
    listener(token);
  }
});
const getAccessToken = vi.fn(() => currentToken);
const subscribeAccessToken = vi.fn(
  (listener: (token: string | null) => void) => {
    tokenListeners.add(listener);
    return () => {
      tokenListeners.delete(listener);
    };
  }
);

vi.mock('axios', () => ({
  default: {
    post: (...args: unknown[]) => post(...args),
  },
}));

vi.mock('react-toastify', () => ({
  toast: { warn: (...args: unknown[]) => toastWarn(...args) },
}));

vi.mock('../authToken', () => ({
  setAccessToken: (token: string | null) => setAccessToken(token),
  getAccessToken: () => getAccessToken(),
  subscribeAccessToken: (listener: (token: string | null) => void) =>
    subscribeAccessToken(listener),
}));

describe('refreshAccessToken', () => {
  beforeEach(() => {
    post.mockReset();
    toastWarn.mockReset();
    currentToken = null;
    tokenListeners.clear();
    setAccessToken.mockClear();
    getAccessToken.mockClear();
    subscribeAccessToken.mockClear();
    vi.resetModules();
    window.history.pushState({}, '', '/dashboard');
  });

  it('dedupes concurrent refresh into one POST', async () => {
    let resolvePost!: (v: unknown) => void;
    post.mockReturnValue(
      new Promise((r) => {
        resolvePost = r;
      })
    );

    const { refreshAccessToken } = await import('./authRefresh');
    const p1 = refreshAccessToken();
    const p2 = refreshAccessToken();
    resolvePost({ data: { token: 't1' } });
    await expect(Promise.all([p1, p2])).resolves.toEqual(['t1', 't1']);
    expect(post).toHaveBeenCalledTimes(1);
    expect(setAccessToken).toHaveBeenCalledWith('t1');
  });

  it('clears token, warns, and rejects with SessionExpiredError on non-silent refresh failure', async () => {
    const rootErr = new Error('refresh cookie missing');
    post.mockRejectedValue(rootErr);
    const { refreshAccessToken, SessionExpiredError } = await import(
      './authRefresh'
    );
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(
      SessionExpiredError
    );
    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(toastWarn).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent notifySessionExpired calls and resets on new token', async () => {
    const setTimeoutSpy = vi
      .spyOn(globalThis, 'setTimeout')
      .mockImplementation(() => 0 as unknown as ReturnType<typeof setTimeout>);
    const { notifySessionExpired, resetAuthRefreshState } = await import(
      './authRefresh'
    );

    notifySessionExpired();
    notifySessionExpired();
    expect(toastWarn).toHaveBeenCalledTimes(1);
    expect(setAccessToken).toHaveBeenCalledTimes(2);
    expect(setAccessToken).toHaveBeenNthCalledWith(1, null);
    expect(setAccessToken).toHaveBeenNthCalledWith(2, null);
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);

    setAccessToken('fresh-token');
    notifySessionExpired();
    expect(toastWarn).toHaveBeenCalledTimes(2);

    resetAuthRefreshState();
    notifySessionExpired();
    expect(toastWarn).toHaveBeenCalledTimes(3);

    setTimeoutSpy.mockRestore();
  });

  it('does not warn on silent refresh failure unless a non-silent caller joins', async () => {
    const authErr = { response: { status: 401 }, message: 'Unauthorized' };
    post.mockRejectedValue(authErr);
    const { refreshAccessToken } = await import('./authRefresh');

    await expect(refreshAccessToken({ silent: true })).rejects.toBe(authErr);
    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(toastWarn).not.toHaveBeenCalled();

    let rejectPost!: (err: unknown) => void;
    post.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectPost = reject;
      })
    );

    const silentP = refreshAccessToken({ silent: true });
    const nonSilentP = refreshAccessToken();
    rejectPost(authErr);

    await expect(silentP).rejects.toMatchObject({ name: 'SessionExpiredError' });
    await expect(nonSilentP).rejects.toMatchObject({
      name: 'SessionExpiredError',
    });
    expect(toastWarn).toHaveBeenCalledTimes(1);
  });

  it('waitForPendingRefresh waits for in-flight refresh and returns latest token', async () => {
    let resolvePost!: (v: unknown) => void;
    post.mockReturnValue(
      new Promise((r) => {
        resolvePost = r;
      })
    );

    const { refreshAccessToken, waitForPendingRefresh } = await import(
      './authRefresh'
    );

    expect(await waitForPendingRefresh()).toBeNull();

    const refreshP = refreshAccessToken();
    const waitP = waitForPendingRefresh();
    resolvePost({ data: { token: 'synced-token' } });

    await refreshP;
    await expect(waitP).resolves.toBe('synced-token');
  });
});
