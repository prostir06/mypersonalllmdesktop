import { resolveAllowedOrigin } from './urlAllowlist';

/** Derive Ollama /api/embed URL from chat completions or base URL. */
export async function resolveOllamaEmbeddingsUrl(chatOrBaseUrl: string): Promise<string> {
  let base = chatOrBaseUrl.trim();
  base = base.replace(/\/v1\/chat\/completions\/?$/i, '');
  base = base.replace(/\/api\/embeddings\/?$/i, '');
  base = base.replace(/\/api\/embed\/?$/i, '');
  base = base.replace(/\/+$/, '');
  const url = `${base}/api/embed`;
  const origin = await resolveAllowedOrigin(url);
  const parsed = new URL(url);
  return `${origin}${parsed.pathname}`;
}
