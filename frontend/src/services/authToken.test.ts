import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  subscribeAccessToken,
} from './authToken';

describe('authToken', () => {
  beforeEach(() => {
    clearAccessToken();
  });

  it('notifies subscribers on setAccessToken and clearAccessToken and supports unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeAccessToken(listener);

    setAccessToken('jwt-1');
    expect(getAccessToken()).toBe('jwt-1');
    expect(listener).toHaveBeenNthCalledWith(1, 'jwt-1');

    clearAccessToken();
    expect(getAccessToken()).toBeNull();
    expect(listener).toHaveBeenNthCalledWith(2, null);

    unsubscribe();
    setAccessToken('jwt-2');
    expect(getAccessToken()).toBe('jwt-2');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
