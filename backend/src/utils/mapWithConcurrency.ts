export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const limit = Math.max(1, Math.floor(concurrency));
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (true) {
      const i = nextIndex;
      nextIndex += 1;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, Math.max(items.length, 0)) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

/** One in-flight call by default: a single local Ollama runner queues extras until axios times out. */
export function getOllamaEmbedConcurrency(): number {
  const n = parseInt(process.env.OLLAMA_EMBED_CONCURRENCY || '1', 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 16) : 1;
}

/** Long enough to wait out a chat turn on the same Ollama before the embed starts. */
export function getOllamaEmbedTimeoutMs(): number {
  const n = parseInt(process.env.OLLAMA_EMBED_TIMEOUT_MS || '120000', 10);
  return Number.isFinite(n) && n >= 1000 ? Math.min(n, 300000) : 120000;
}
