import prisma from '../../config/prisma';
import { hasContentTsvColumn } from './schemaColumns';
import type { FtsRow } from './retrieveTypes';

/** Tokenize a raw query into unique lowercase Unicode words joined with `|` for Postgres `to_tsquery`. */
export function buildOrTsQueryInput(rawQuery: string): string {
  const tokens = rawQuery.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const t of tokens) {
    if (seen.has(t)) continue;
    seen.add(t);
    unique.push(t);
    if (unique.length >= 24) break;
  }
  return unique.join(' | ');
}

export async function queryFtsRows(
  queryText: string,
  userId: number,
  documentIds: number[],
  limit: number
): Promise<FtsRow[]> {
  const tsQueryInput = buildOrTsQueryInput(queryText);
  if (!tsQueryInput) return [];

  const hasTsv = await hasContentTsvColumn();
  const matchClause = hasTsv
    ? `dc.content_tsv @@ to_tsquery('simple', $1)`
    : `to_tsvector('simple', dc.content) @@ to_tsquery('simple', $1)`;
  const rankExpr = hasTsv
    ? `ts_rank_cd(dc.content_tsv, to_tsquery('simple', $1))`
    : `ts_rank_cd(to_tsvector('simple', dc.content), to_tsquery('simple', $1))`;

  const params: unknown[] = [tsQueryInput, userId];
  let query = `
    SELECT dc.id AS chunk_id, d.id AS document_id, dc.chunk_index, dc.content, d.filename,
           ${rankExpr} AS rank
    FROM document_chunks dc
    JOIN documents d ON d.id = dc.document_id
    WHERE d.user_id = $2
      AND d.status = 'ready'
      AND ${matchClause}
  `;

  if (documentIds.length > 0) {
    params.push(documentIds);
    query += ` AND d.id = ANY($${params.length}::int[])`;
  }

  params.push(Math.max(limit * 3, limit));
  query += ` ORDER BY rank DESC LIMIT $${params.length}`;

  return (await prisma.$queryRawUnsafe(query, ...params)) as FtsRow[];
}
