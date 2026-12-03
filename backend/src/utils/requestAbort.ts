import type { IncomingMessage, ServerResponse } from 'http';

type AbortListenerEmitter = {
  on: (event: string, listener: () => void) => unknown;
  off?: (event: string, listener: () => void) => unknown;
  removeListener?: (event: string, listener: () => void) => unknown;
};

function detachListener(
  emitter: AbortListenerEmitter,
  event: string,
  listener: () => void
): void {
  if (typeof emitter.off === 'function') {
    emitter.off(event, listener);
  } else if (typeof emitter.removeListener === 'function') {
    emitter.removeListener(event, listener);
  }
}

/**
 * Abort when the HTTP client disconnects before the response finishes.
 * Normal completion (writableEnded / finish) detaches listeners without aborting.
 */
export function bindClientAbortSignal(
  req: AbortListenerEmitter | Pick<IncomingMessage, 'on' | 'off' | 'removeListener'>,
  res: (AbortListenerEmitter | Pick<ServerResponse, 'on' | 'off' | 'removeListener'>) & {
    writableEnded: boolean;
  }
): AbortSignal {
  const ac = new AbortController();
  const reqEmitter = req as AbortListenerEmitter;
  const resEmitter = res as AbortListenerEmitter;

  const cleanup = () => {
    detachListener(reqEmitter, 'aborted', onAbort);
    detachListener(resEmitter, 'close', onClose);
    detachListener(resEmitter, 'finish', cleanup);
  };

  const onAbort = () => {
    cleanup();
    if (!ac.signal.aborted) {
      ac.abort();
    }
  };

  const onClose = () => {
    const ended = res.writableEnded;
    cleanup();
    if (!ended && !ac.signal.aborted) {
      ac.abort();
    }
  };

  reqEmitter.on('aborted', onAbort);
  resEmitter.on('close', onClose);
  resEmitter.on('finish', cleanup);
  return ac.signal;
}

export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = (error as { name?: string }).name;
  const code = (error as { code?: string }).code;
  return name === 'AbortError' || code === 'ERR_CANCELED' || code === 'ABORT_ERR';
}
