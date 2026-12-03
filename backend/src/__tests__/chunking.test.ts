jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {},
}));

import { chunkText } from '../services/documents/chunking';
import { insertChunks } from '../services/documents/indexing';

describe('chunkText', () => {
  it('keeps ## Sheet: header on each chunk of a long sheet', () => {
    const rows = Array.from({ length: 40 }, (_, i) => `row-${i}-${'x'.repeat(40)}`);
    const text = `## Sheet: Sales\n${rows.join('\n')}`;
    const chunks = chunkText(text, 200, 20);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.startsWith('## Sheet: Sales')).toBe(true);
    }
  });

  it('guards against overlap >= chunkSize without infinite loops', () => {
    const text = 'A'.repeat(250);
    const chunks = chunkText(text, 50, 100);
    expect(chunks.length).toBeGreaterThan(1);
  });

  it('caps overly long ## Sheet: header prefixes and splits ## Sheet: without trailing space', () => {
    const longHeader = `## Sheet:${'LongSheetName_'.repeat(20)}`;
    const body = Array.from({ length: 10 }, (_, i) => `line-${i}-${'z'.repeat(30)}`).join('\n');
    const text = `${longHeader}\n${body}\n## Sheet:Short\nrow1`;
    const chunks = chunkText(text, 120, 10);
    expect(chunks.some((c) => c.includes('...\n'))).toBe(true);
    expect(chunks.some((c) => c.startsWith('## Sheet:Short'))).toBe(true);
  });
});

describe('insertChunks SQL batching', () => {
  it('batches SQL INSERT writes by 500 rows', async () => {
    const executeRawUnsafe = jest.fn().mockResolvedValue(500);
    const createMany = jest.fn().mockResolvedValue({ count: 500 });
    const chunks = Array.from({ length: 501 }, (_, i) => `c-${i}`);
    const embeddings = chunks.map(() => [0.1, 0.2]);

    await insertChunks(
      { documentChunk: { createMany }, $executeRawUnsafe: executeRawUnsafe },
      1,
      chunks,
      embeddings,
      true
    );

    expect(executeRawUnsafe).toHaveBeenCalledTimes(2);
  });
});
