import { parseSheetName } from './sheetContext';
import type { ChatMessage, RagSource } from './types';
import { UNTRUSTED_DOCUMENT_DISCLAIMER, wrapUntrustedDocument } from './untrusted';

const DEFAULT_MAX_SYSTEM_CONTEXT_CHARS = 32_000;
const MIN_MAX_SYSTEM_CONTEXT_CHARS = 4_000;

export function resolveMaxSystemContextChars(): number {
  const raw = process.env.MAX_SYSTEM_CONTEXT_CHARS?.trim();
  if (!raw) return DEFAULT_MAX_SYSTEM_CONTEXT_CHARS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_MAX_SYSTEM_CONTEXT_CHARS;
  }
  return Math.max(MIN_MAX_SYSTEM_CONTEXT_CHARS, Math.floor(parsed));
}

export function fitToBudget(text: string, maxChars: number): string {
  if (maxChars <= 0) return '';
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars);
}

export function pushBudgetedMessage(
  target: ChatMessage[],
  msg: ChatMessage,
  remaining: number
): number {
  if (remaining <= 0) return 0;
  if (typeof msg.content !== 'string') {
    target.push(msg);
    return 0;
  }
  const fitted = fitToBudget(msg.content, remaining);
  if (!fitted) return 0;
  target.push({ ...msg, content: fitted });
  return fitted.length;
}

export function buildBudgetedRagText(
  relevantChunks: Array<{
    content: string;
    filename: string;
    similarity?: number;
    document_id?: number;
    chunk_index?: number;
  }>,
  searchMethod: string,
  remaining: number
): { text: string; sources: RagSource[] } {
  const prefix = `${UNTRUSTED_DOCUMENT_DISCLAIMER}\n\n📄 КОНТЕКСТ З ЗАВАНТАЖЕНИХ ДОКУМЕНТІВ (${searchMethod}):`;
  const sep = '\n\n';
  if (remaining <= prefix.length + sep.length) {
    return { text: '', sources: [] };
  }

  const blocks: string[] = [];
  const sources: RagSource[] = [];
  let used = prefix.length;

  for (const c of relevantChunks) {
    const sheet = parseSheetName(c.content);
    const docId = Number(c.document_id);
    const chunkIdx = Number(c.chunk_index);
    const source: RagSource = {
      filename: c.filename,
      similarity: typeof c.similarity === 'number' ? c.similarity : undefined,
      ...(Number.isFinite(docId) ? { document_id: docId } : {}),
      ...(Number.isFinite(chunkIdx) ? { chunk_index: chunkIdx } : {}),
      ...(sheet ? { sheet } : {}),
    };
    const wrapped = wrapUntrustedDocument(c.filename, c.content);

    if (used + sep.length + wrapped.length <= remaining) {
      blocks.push(wrapped);
      used += sep.length + wrapped.length;
      sources.push(source);
      continue;
    }

    if (blocks.length === 0) {
      const emptyWrapLen = wrapUntrustedDocument(c.filename, '').length;
      const availBody = remaining - used - sep.length - emptyWrapLen;
      if (availBody > 0) {
        blocks.push(wrapUntrustedDocument(c.filename, c.content.slice(0, availBody)));
        sources.push(source);
      }
    }
    break;
  }

  if (blocks.length === 0) {
    return { text: '', sources: [] };
  }

  return { text: [prefix, ...blocks].join(sep), sources };
}

export function buildBudgetedAttachments(
  attachments: Array<{ filename: string; content: string }>,
  remaining: number
): string {
  const sep = '\n\n';
  const prefix = `${UNTRUSTED_DOCUMENT_DISCLAIMER}${sep}`;
  const suffix = '\n[...текст скорочено за лімітом контексту]';
  const items = attachments.map((a) => ({
    filename: a.filename,
    body: a.content.trim(),
    wrapOverhead: wrapUntrustedDocument(a.filename, '').length,
  }));

  const full = `${prefix}${items
    .map((it) => wrapUntrustedDocument(it.filename, it.body))
    .join(sep)}`;
  if (full.length <= remaining) {
    return full;
  }

  const totalWrapOverhead =
    items.reduce((sum, it) => sum + it.wrapOverhead, 0) +
    Math.max(0, items.length - 1) * sep.length;
  const bodyBudget =
    remaining - prefix.length - totalWrapOverhead - items.length * suffix.length;

  if (bodyBudget <= 0) {
    if (items.length === 0) return '';
    const first = items[0];
    const singleAvail =
      remaining - prefix.length - first.wrapOverhead - suffix.length;
    if (singleAvail <= 0) return '';
    return `${prefix}${wrapUntrustedDocument(
      first.filename,
      `${first.body.slice(0, singleAvail)}${suffix}`
    )}`;
  }

  const totalLen = items.reduce((sum, it) => sum + it.body.length, 0);
  const takes = items.map((it) =>
    Math.min(
      it.body.length,
      Math.max(0, Math.floor(bodyBudget * (it.body.length / totalLen)))
    )
  );

  const computeUsed = () =>
    prefix.length +
    totalWrapOverhead +
    items.reduce(
      (sum, it, idx) =>
        sum + takes[idx] + (takes[idx] < it.body.length ? suffix.length : 0),
      0
    );

  let leftover = remaining - computeUsed();
  for (let idx = 0; idx < items.length && leftover > 0; idx += 1) {
    const deficit = items[idx].body.length - takes[idx];
    if (deficit <= 0) continue;
    const add = Math.min(deficit, leftover);
    takes[idx] += add;
    leftover -= add;
  }

  const rendered = items.map((it, idx) => {
    const body =
      takes[idx] < it.body.length
        ? `${it.body.slice(0, takes[idx])}${suffix}`
        : it.body;
    return wrapUntrustedDocument(it.filename, body);
  });

  return `${prefix}${rendered.join(sep)}`;
}
