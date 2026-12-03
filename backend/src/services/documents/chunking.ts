function chunkPlain(
  cleaned: string,
  chunkSize: number,
  overlap: number
): string[] {
  const safeSize = Math.max(20, chunkSize);
  const safeOverlap = Math.max(0, Math.min(overlap, Math.floor(safeSize / 2)));
  if (cleaned.length <= safeSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(cleaned.length, start + safeSize);

    if (end < cleaned.length) {
      const lastBreak = cleaned.lastIndexOf('\n\n', end);
      if (lastBreak > start + safeSize / 2) {
        end = lastBreak;
      } else {
        const lastSentence = cleaned.lastIndexOf('. ', end);
        if (lastSentence > start + safeSize / 2) {
          end = lastSentence + 1;
        }
      }
    }

    const chunk = cleaned.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= cleaned.length) break;
    start = Math.max(start + 1, end - safeOverlap);
  }

  return chunks;
}

function chunkSheetBlock(
  block: string,
  chunkSize: number,
  overlap: number
): string[] {
  const trimmed = block.trim();
  if (!trimmed) return [];

  const nl = trimmed.indexOf('\n');
  const firstLine = nl === -1 ? trimmed : trimmed.slice(0, nl);
  if (!firstLine.startsWith('## Sheet:')) {
    return chunkPlain(trimmed, chunkSize, overlap);
  }

  const body = nl === -1 ? '' : trimmed.slice(nl + 1);
  if (!body.trim()) return [trimmed];
  if (trimmed.length <= chunkSize) return [trimmed];

  const maxPrefix = Math.floor(chunkSize / 2);
  let prefix = `${firstLine}\n`;
  if (prefix.length >= maxPrefix) {
    prefix = `${firstLine.slice(0, Math.max(16, maxPrefix - 4))}...\n`;
  }
  const innerSize = Math.max(1, chunkSize - prefix.length);
  return chunkPlain(body, innerSize, overlap).map((c) =>
    c.startsWith(firstLine) ? c : prefix + c
  );
}

export function chunkText(
  text: string,
  chunkSize = 1500,
  overlap = 300
): string[] {
  if (!text || typeof text !== 'string') return [];

  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  if (/^## Sheet:/m.test(cleaned)) {
    return cleaned
      .split(/(?=^## Sheet:)/m)
      .flatMap((block) => chunkSheetBlock(block, chunkSize, overlap));
  }

  return chunkPlain(cleaned, chunkSize, overlap);
}
