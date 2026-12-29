export type HybridVectorRow = {
  key: string;
  content: string;
  filename: string;
  similarity: number;
  documentId?: number;
  chunkIndex?: number;
};

export type HybridFtsRow = {
  key: string;
  content: string;
  filename: string;
  rank: number;
  documentId?: number;
  chunkIndex?: number;
};

export type HybridFusedRow = {
  key: string;
  content: string;
  filename: string;
  score: number;
  documentId?: number;
  chunkIndex?: number;
};

/** Scale FTS ranks to 0..1 relative to the max rank in this result set. */
export function normalizeFtsRanks<T extends { rank: number }>(rows: T[]): T[] {
  const max = rows.reduce((m, r) => Math.max(m, Number(r.rank) || 0), 0);
  if (max <= 0) {
    return rows.map((r) => ({ ...r, rank: 0 }));
  }
  return rows.map((r) => ({ ...r, rank: (Number(r.rank) || 0) / max }));
}

/** Weighted score fusion for vector + keyword hits (FTS ranks max-normalized). */
export function hybridFuse(
  vectorRows: HybridVectorRow[],
  ftsRows: HybridFtsRow[],
  alpha = 0.75,
  beta = 0.25
): HybridFusedRow[] {
  if (ftsRows.length === 0) {
    return vectorRows
      .map((v) => ({
        key: v.key,
        content: v.content,
        filename: v.filename,
        score: v.similarity,
        ...(v.documentId !== undefined ? { documentId: v.documentId } : {}),
        ...(v.chunkIndex !== undefined ? { chunkIndex: v.chunkIndex } : {}),
      }))
      .sort((a, b) => b.score - a.score);
  }

  const byKey = new Map<string, HybridFusedRow>();
  const scaledFts = normalizeFtsRanks(ftsRows);

  for (const v of vectorRows) {
    byKey.set(v.key, {
      key: v.key,
      content: v.content,
      filename: v.filename,
      score: v.similarity,
      ...(v.documentId !== undefined ? { documentId: v.documentId } : {}),
      ...(v.chunkIndex !== undefined ? { chunkIndex: v.chunkIndex } : {}),
    });
  }

  for (const f of scaledFts) {
    const add = beta * f.rank;
    const existing = byKey.get(f.key);
    if (existing) {
      if (add > 0) {
        existing.score = Math.min(
          1,
          Math.max(existing.score, alpha * existing.score + add)
        );
      }
      if (existing.documentId === undefined && f.documentId !== undefined) {
        existing.documentId = f.documentId;
      }
      if (existing.chunkIndex === undefined && f.chunkIndex !== undefined) {
        existing.chunkIndex = f.chunkIndex;
      }
    } else {
      // Scale FTS-only hits into [0.25, 0.75] so strong keyword matches survive minSimilarity=0.25.
      const ftsOnlyScore = f.rank > 0 ? Math.min(1, 0.25 + 0.5 * f.rank) : 0;
      byKey.set(f.key, {
        key: f.key,
        content: f.content,
        filename: f.filename,
        score: ftsOnlyScore,
        ...(f.documentId !== undefined ? { documentId: f.documentId } : {}),
        ...(f.chunkIndex !== undefined ? { chunkIndex: f.chunkIndex } : {}),
      });
    }
  }

  return [...byKey.values()].sort((a, b) => b.score - a.score);
}
