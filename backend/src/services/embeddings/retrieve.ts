import prisma from '../../config/prisma';
import logger from '../../logger';
import {
  packRelevantChunks,
  type PackRagOptions,
} from '../../utils/packRelevantChunks';
import { hybridFuse, normalizeFtsRanks } from './hybridFusion';
import { queryFtsRows } from './ftsSearch';
import { hasEmbeddingColumn } from './schemaColumns';
import { queryVectorRows } from './vectorSearch';
import type { EmbeddingProviderName } from './types';
import type { FtsRow, RelevantChunk, VectorRow } from './retrieveTypes';

function packFtsRows(
  ftsRows: FtsRow[],
  packOptions: PackRagOptions,
  limit: number
): RelevantChunk[] {
  return packRelevantChunks(
    normalizeFtsRanks(ftsRows).map((r) => ({
      content: r.content,
      filename: r.filename,
      similarity: r.rank || 0.5,
      ...(r.document_id !== undefined ? { document_id: r.document_id } : {}),
      ...(r.chunk_index !== undefined ? { chunk_index: r.chunk_index } : {}),
    })),
    { minSimilarity: 0, maxChars: packOptions.maxChars }
  ).slice(0, limit);
}

async function queryRecencyFallback(
  userId: number,
  documentIds: number[],
  limit: number,
  packOptions: PackRagOptions
): Promise<RelevantChunk[]> {
  logger.info(
    'EmbeddingService: Using fallback chunk selection (no pgvector or no embeddings)'
  );
  const fallbackParams: unknown[] = [userId];
  let fallbackQuery = `
    SELECT d.id AS document_id, dc.chunk_index, dc.content, d.filename
    FROM document_chunks dc
    JOIN documents d ON d.id = dc.document_id
    WHERE d.user_id = $1
      AND d.status = 'ready'
  `;

  if (documentIds.length > 0) {
    fallbackParams.push(documentIds);
    fallbackQuery += ` AND d.id = ANY($${fallbackParams.length}::int[])`;
  }

  fallbackParams.push(limit * 2);
  fallbackQuery += ` ORDER BY d.created_at DESC, dc.chunk_index ASC, dc.id ASC LIMIT $${fallbackParams.length}`;

  const fallbackRows = (await prisma.$queryRawUnsafe(
    fallbackQuery,
    ...fallbackParams
  )) as Array<{
    document_id?: number;
    chunk_index?: number;
    content: string;
    filename: string;
  }>;

  const maxChars = packOptions.maxChars ?? 6000;
  const packed: RelevantChunk[] = [];
  let used = 0;

  for (const r of fallbackRows) {
    const len = String(r.content || '').length;
    if (packed.length > 0 && used + len > maxChars) break;
    packed.push({
      content: r.content,
      filename: r.filename,
      ...(r.document_id !== undefined ? { document_id: r.document_id } : {}),
      ...(r.chunk_index !== undefined ? { chunk_index: r.chunk_index } : {}),
    });
    used += len;
  }

  return packed.slice(0, limit);
}

export async function findRelevantChunks(
  queryEmbedding: number[] | null,
  userId: number,
  documentIds: number[] = [],
  limit = 5,
  packOptions: PackRagOptions = {},
  embeddingProvider?: EmbeddingProviderName | null,
  queryText?: string
): Promise<RelevantChunk[]> {
  try {
    const trimmed = queryText?.trim() || '';
    const hasPgVector = await hasEmbeddingColumn();

    const vectorPromise =
      hasPgVector && queryEmbedding
        ? queryVectorRows(
            queryEmbedding,
            userId,
            documentIds,
            limit,
            embeddingProvider
          )
        : Promise.resolve([] as VectorRow[]);

    const ftsPromise = trimmed
      ? queryFtsRows(trimmed, userId, documentIds, limit)
      : Promise.resolve([] as FtsRow[]);

    const [vectorRows, ftsRows] = await Promise.all([
      vectorPromise,
      ftsPromise,
    ]);

    if (trimmed && queryEmbedding && vectorRows.length > 0) {
      const fused = hybridFuse(
        vectorRows.map((r) => ({
          key: String(r.chunk_id),
          content: r.content,
          filename: r.filename,
          similarity: Number(r.similarity),
          ...(r.document_id !== undefined ? { documentId: r.document_id } : {}),
          ...(r.chunk_index !== undefined ? { chunkIndex: r.chunk_index } : {}),
        })),
        ftsRows.map((r) => ({
          key: String(r.chunk_id),
          content: r.content,
          filename: r.filename,
          rank: Number(r.rank),
          ...(r.document_id !== undefined ? { documentId: r.document_id } : {}),
          ...(r.chunk_index !== undefined ? { chunkIndex: r.chunk_index } : {}),
        }))
      );
      const packed = packRelevantChunks(
        fused.map((r) => ({
          content: r.content,
          filename: r.filename,
          similarity: r.score,
          ...(r.documentId !== undefined ? { document_id: r.documentId } : {}),
          ...(r.chunkIndex !== undefined ? { chunk_index: r.chunkIndex } : {}),
        })),
        packOptions
      ).slice(0, limit);
      if (packed.length > 0) {
        logger.info(
          `EmbeddingService: Found ${packed.length} relevant chunks via hybrid search (${embeddingProvider || 'any'})`
        );
        return packed;
      }
    }

    if (trimmed && ftsRows.length > 0 && !queryEmbedding) {
      const packed = packFtsRows(ftsRows, packOptions, limit);
      if (packed.length > 0) {
        logger.info(
          `EmbeddingService: Found ${packed.length} relevant chunks via FTS`
        );
        return packed;
      }
    }

    if (!trimmed && vectorRows.length > 0) {
      const packed = packRelevantChunks(vectorRows, packOptions).slice(
        0,
        limit
      );
      if (packed.length > 0) {
        logger.info(
          `EmbeddingService: Found ${packed.length} relevant chunks via vector search (${embeddingProvider || 'any'})`
        );
        return packed;
      }
    }

    if (trimmed && ftsRows.length > 0 && vectorRows.length === 0) {
      const packed = packFtsRows(ftsRows, packOptions, limit);
      if (packed.length > 0) {
        logger.info(
          `EmbeddingService: Found ${packed.length} relevant chunks via FTS (vector empty)`
        );
        return packed;
      }
    }

    if (!hasPgVector || !queryEmbedding) {
      return queryRecencyFallback(userId, documentIds, limit, packOptions);
    }

    return [];
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const requestId = packOptions.requestId || '-';
    const ids = documentIds.length > 0 ? documentIds.join(',') : '-';
    logger.error(
      `EmbeddingService.findRelevantChunks error: ${message} requestId=${requestId} userId=${userId} documentIds=${ids}`
    );
    throw error instanceof Error ? error : new Error(message);
  }
}
