export type ClosableHttpServer = {
  closeIdleConnections?: () => void;
  closeAllConnections?: () => void;
};

export async function runShutdown(opts: {
  server?: ClosableHttpServer;
  close: () => Promise<void>;
  disconnect: () => Promise<void>;
  timeoutMs?: number;
}): Promise<void> {
  const timeoutMs = opts.timeoutMs ?? 25_000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      opts.server?.closeAllConnections?.();
      reject(new Error('shutdown timeout'));
    }, timeoutMs);
  });
  try {
    await Promise.race([
      (async () => {
        opts.server?.closeIdleConnections?.();
        await opts.close();
        await opts.disconnect();
      })(),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
