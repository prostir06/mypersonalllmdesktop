import prisma from '../config/prisma';
import logger from '../logger';
import { resolveEmbeddingContext } from './embeddings/resolveEmbeddingContext';
import { getMaxUploadBytes } from '../utils/fileMagic';
import { enqueueDocumentJob, DocumentQueueFullError } from '../utils/documentJobQueue';
import { chunkText as chunkTextImpl } from './documents/chunking';
import { extractText as extractTextImpl } from './documents/extraction';
import {
  finalizeUpload as finalizeUploadImpl,
  reindexEmbeddings as reindexEmbeddingsImpl,
  retryIndexing as retryIndexingImpl,
  type FileMeta,
  type UploadSource,
} from './documents/indexing';
import { toPublicDocument } from './documents/publicDocument';
import { deleteTempUpload, writeTempUpload } from './documents/tempUploads';

type FileInfo = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
  path?: string;
};

type EnqueueFn = (job: () => void | Promise<void>) => boolean | void;

function defaultEnqueue(job: () => void | Promise<void>): boolean {
  return enqueueDocumentJob(job);
}

class DocumentService {
  static chunkText(text: string, chunkSize = 1500, overlap = 300): string[] {
    return chunkTextImpl(text, chunkSize, overlap);
  }

  static async extractText(
    buffer: Buffer,
    mimetype: string,
    originalname: string
  ): Promise<string> {
    return extractTextImpl(buffer, mimetype, originalname);
  }

  static assertWithinSizeLimit(fileInfo: FileInfo): void {
    const { size } = fileInfo;
    const maxBytes = getMaxUploadBytes();
    if (size > maxBytes) {
      throw new Error(`Файл перевищує ліміт розміру (${maxBytes} байт)`);
    }
  }

  /** Accept upload immediately; process parse/embed in background. */
  static async acceptUpload(
    fileInfo: FileInfo,
    userId: number,
    enqueue: EnqueueFn = defaultEnqueue
  ) {
    this.assertWithinSizeLimit(fileInfo);
    const { originalname, mimetype, size, buffer, path: diskPath } = fileInfo;
    const tempPath = diskPath ?? await writeTempUpload(buffer!);

    let doc;
    try {
      doc = await prisma.document.create({
        data: {
          userId,
          filename: originalname,
          fileType: mimetype,
          fileSize: size,
          status: 'pending',
          stagingPath: tempPath,
        },
      });
    } catch (createErr: unknown) {
      await deleteTempUpload(tempPath);
      throw createErr;
    }

    const accepted = enqueue(async () => {
      try {
        await this.finalizeUpload(
          doc.id,
          userId,
          { originalname, mimetype, size },
          tempPath
        );
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error(`Background finalize failed for document ${doc.id}: ${message}`);
      }
    });
    if (accepted === false) {
      await prisma.document.delete({ where: { id: doc.id } }).catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        logger.error(
          `Failed to remove document ${doc.id} after the indexing queue was full: ${message}`
        );
      });
      await deleteTempUpload(tempPath);
      throw new DocumentQueueFullError();
    }

    return { document: toPublicDocument(doc) };
  }

  /** Parse, chunk, embed an already-created pending document. */
  static async finalizeUpload(
    docId: number,
    userId: number,
    meta: FileMeta,
    source: UploadSource
  ) {
    return finalizeUploadImpl(docId, userId, meta, source);
  }

  /** Re-queue indexing for a failed document when staging file still exists. */
  static async retryIndexing(
    docId: number,
    userId: number,
    enqueue: EnqueueFn = defaultEnqueue
  ) {
    return retryIndexingImpl(docId, userId, enqueue);
  }

  /** Re-embed existing chunks (e.g. after enabling Ollama embeddings). */
  static async reindexEmbeddings(docId: number, userId: number) {
    return reindexEmbeddingsImpl(docId, userId);
  }

  static async getChunks(
    docId: number,
    userId: number,
    limit = 5,
    offset = 0
  ) {
    const doc = await prisma.document.findFirst({
      where: { id: docId, userId },
      select: { id: true },
    });
    if (!doc) return null;

    const where = { documentId: docId };
    const [rows, total] = await Promise.all([
      prisma.documentChunk.findMany({
        where,
        orderBy: { chunkIndex: 'asc' },
        take: limit,
        skip: offset,
        select: { chunkIndex: true, content: true },
      }),
      prisma.documentChunk.count({ where }),
    ]);

    return {
      items: rows.map((row) => ({
        chunk_index: row.chunkIndex,
        content: row.content,
      })),
      total,
      limit,
      offset,
    };
  }

  static async getByUser(userId: number, limit = 50, offset = 0) {
    const embedCtx = await resolveEmbeddingContext(userId);
    const where = { userId };
    const [rows, total] = await Promise.all([
      prisma.document.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: { _count: { select: { chunks: true } } },
      }),
      prisma.document.count({ where }),
    ]);

    return {
      items: rows.map((row) => toPublicDocument(row, row._count.chunks, embedCtx)),
      total,
      limit,
      offset,
    };
  }

  static async getStatuses(userId: number, ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await prisma.document.findMany({
      where: { userId, id: { in: ids } },
      select: {
        id: true,
        filename: true,
        status: true,
        failureReason: true,
        embeddingsCount: true,
      },
    });
    return rows.map((row) => ({
      id: row.id,
      filename: row.filename,
      status: row.status || 'ready',
      failure_reason: row.failureReason ?? undefined,
      has_embeddings: (row.embeddingsCount ?? 0) > 0,
    }));
  }

  static async getById(docId: number, userId: number) {
    const embedCtx = await resolveEmbeddingContext(userId);
    const row = await prisma.document.findFirst({
      where: { id: docId, userId },
      include: { _count: { select: { chunks: true } } },
    });
    if (!row) return null;
    return toPublicDocument(row, row._count.chunks, embedCtx);
  }

  static async delete(docId: number, userId: number): Promise<boolean> {
    const row = await prisma.document.findFirst({
      where: { id: docId, userId },
      select: { stagingPath: true },
    });
    if (!row) return false;

    const result = await prisma.document.deleteMany({
      where: { id: docId, userId },
    });

    if (result.count > 0 && row.stagingPath) {
      await deleteTempUpload(row.stagingPath);
    }

    return result.count > 0;
  }
  static mergeOrderedChunks(chunks: string[]): string {
    if (chunks.length === 0) return '';
    let merged = chunks[0];
    for (let i = 1; i < chunks.length; i += 1) {
      const next = chunks[i];
      if (!next) continue;
      const maxOverlap = Math.min(400, merged.length, next.length);
      let overlapLen = 0;
      for (let len = maxOverlap; len >= 20; len -= 1) {
        if (merged.slice(-len) === next.slice(0, len)) {
          overlapLen = len;
          break;
        }
      }
      merged = overlapLen > 0 ? merged + next.slice(overlapLen) : `${merged}\n\n${next}`;
    }
    return merged;
  }

  static async getFullContent(docId: number, userId: number) {
    const doc = await prisma.document.findFirst({
      where: { id: docId, userId },
      select: {
        id: true,
        filename: true,
        fileType: true,
        status: true,
      },
    });
    if (!doc) return { status: 'not_found' as const };
    if (doc.status && doc.status !== 'ready') {
      return { status: 'not_ready' as const, docStatus: doc.status };
    }

    const rows = await prisma.documentChunk.findMany({
      where: { documentId: docId },
      orderBy: { chunkIndex: 'asc' },
      select: { chunkIndex: true, content: true },
    });

    const content = this.mergeOrderedChunks(rows.map((r) => r.content));
    return {
      status: 'ok' as const,
      data: {
        id: doc.id,
        filename: doc.filename,
        file_type: doc.fileType,
        content,
      },
    };
  }

}

export default DocumentService;
