import {
  bindClientAbortSignal,
  isAbortError,
} from '../utils/requestAbort';

function fakePair() {
  const reqListeners: Record<string, Array<() => void>> = {};
  const resListeners: Record<string, Array<() => void>> = {};
  const req = {
    on: jest.fn((event: string, cb: () => void) => {
      (reqListeners[event] ||= []).push(cb);
    }),
    off: jest.fn((event: string, cb: () => void) => {
      reqListeners[event] = (reqListeners[event] || []).filter((fn) => fn !== cb);
    }),
  };
  const res = {
    writableEnded: false,
    on: jest.fn((event: string, cb: () => void) => {
      (resListeners[event] ||= []).push(cb);
    }),
    off: jest.fn((event: string, cb: () => void) => {
      resListeners[event] = (resListeners[event] || []).filter((fn) => fn !== cb);
    }),
  };
  return { req, res, reqListeners, resListeners };
}

describe('requestAbort', () => {
  it('aborts when the response closes before it finishes', () => {
    const { req, res, resListeners } = fakePair();
    const signal = bindClientAbortSignal(req, res);
    resListeners.close.forEach((cb) => cb());
    expect(signal.aborted).toBe(true);
  });

  it('aborts when the request emits aborted', () => {
    const { req, res, reqListeners } = fakePair();
    const signal = bindClientAbortSignal(req, res);
    expect(reqListeners.aborted?.length).toBe(1);
    reqListeners.aborted.forEach((cb) => cb());
    expect(signal.aborted).toBe(true);
  });

  it('does not abort when the response already finished and detaches listeners on finish', () => {
    const { req, res, reqListeners, resListeners } = fakePair();
    const signal = bindClientAbortSignal(req, res);
    res.writableEnded = true;
    resListeners.finish.forEach((cb) => cb());
    expect(reqListeners.aborted).toHaveLength(0);
    expect(resListeners.close).toHaveLength(0);
    expect(resListeners.finish).toHaveLength(0);
    expect(signal.aborted).toBe(false);
  });

  it('detects abort-like errors', () => {
    expect(isAbortError(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe(
      true
    );
    expect(isAbortError(Object.assign(new Error('x'), { code: 'ERR_CANCELED' }))).toBe(
      true
    );
    expect(isAbortError(new Error('other'))).toBe(false);
  });
});
