import {
  hybridFuse,
  normalizeFtsRanks,
} from '../services/embeddings/hybridFusion';

describe('normalizeFtsRanks', () => {
  it('scales ranks relative to the max in the set', () => {
    const scaled = normalizeFtsRanks([
      { rank: 0.4 },
      { rank: 0.8 },
    ]);
    expect(scaled[0].rank).toBeCloseTo(0.5, 5);
    expect(scaled[1].rank).toBeCloseTo(1, 5);
  });

  it('maps all-zero ranks to 0', () => {
    expect(normalizeFtsRanks([{ rank: 0 }, { rank: 0 }])).toEqual([
      { rank: 0 },
      { rank: 0 },
    ]);
  });
});

describe('hybridFuse', () => {
  it('merges vector and fts scores for the same chunk key', () => {
    const fused = hybridFuse(
      [
        {
          key: '1',
          content: 'same chunk',
          filename: 'a.txt',
          similarity: 0.8,
        },
      ],
      [
        {
          key: '1',
          content: 'same chunk',
          filename: 'a.txt',
          rank: 0.5,
        },
      ]
    );

    expect(fused).toHaveLength(1);
    expect(fused[0].score).toBeCloseTo(0.8 * 0.75 + 1 * 0.25, 5);
  });

  it('includes fts-only rows with score > 0.25 when vector misses them and preserves citation metadata', () => {
    const fused = hybridFuse(
      [],
      [
        {
          key: '2',
          content: 'keyword only',
          filename: 'b.txt',
          rank: 0.9,
          documentId: 42,
          chunkIndex: 3,
        },
      ]
    );

    expect(fused).toEqual([
      expect.objectContaining({
        key: '2',
        content: 'keyword only',
        filename: 'b.txt',
        score: 0.75,
        documentId: 42,
        chunkIndex: 3,
      }),
    ]);
  });

  it('does not penalize vector hits when ftsRows is empty', () => {
    const fused = hybridFuse(
      [
        {
          key: '1',
          content: 'vector hit',
          filename: 'a.txt',
          similarity: 0.3,
        },
      ],
      []
    );

    expect(fused).toHaveLength(1);
    expect(fused[0].score).toBeCloseTo(0.3, 5);
    expect(fused[0].score).toBeGreaterThanOrEqual(0.25);
  });

  it('preserves vector-only chunk score when ftsRows only matches other chunks', () => {
    const fused = hybridFuse(
      [
        {
          key: '1',
          content: 'vector only',
          filename: 'a.txt',
          similarity: 0.3,
        },
      ],
      [
        {
          key: '99',
          content: 'other chunk',
          filename: 'b.txt',
          rank: 0.9,
        },
      ]
    );

    const vectorOnly = fused.find((r) => r.key === '1');
    expect(vectorOnly?.score).toBeCloseTo(0.3, 5);
    expect(vectorOnly?.score).toBeGreaterThanOrEqual(0.25);
  });
});
