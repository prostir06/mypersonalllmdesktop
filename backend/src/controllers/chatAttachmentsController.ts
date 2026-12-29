import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import logger from '../logger';
import { extractTextOffThread } from '../services/documents/extractOffThread';
import { jsonError } from '../utils/httpJson';
import {
  getUploadsDir,
  isAllowedUploadType,
  sanitizeUploadFilename,
} from '../middleware/upload';
import type { AuthRequest } from '../types/express';

const MAX_ATTACHMENT_CHARS = 12000;

export async function uploadChatAttachment(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const file = req.file as { path: string; mimetype: string; originalname: string } | undefined;
  if (!file) {
    jsonError(res, req, 400, 'File is required');
    return;
  }

  const uploadsRoot = path.resolve(getUploadsDir('chat-temp'));
  const rootPrefix = uploadsRoot.endsWith(path.sep)
    ? uploadsRoot
    : uploadsRoot + path.sep;
  const safeFilePath = file.path
    ? path.resolve(uploadsRoot, path.basename(file.path))
    : '';
  if (!safeFilePath || !safeFilePath.startsWith(rootPrefix)) {
    jsonError(res, req, 400, 'Invalid attachment path');
    return;
  }

  try {
    const sanitized = file.originalname
      ? sanitizeUploadFilename(file.originalname)
      : '';
    file.originalname = sanitized;
    const mime = file.mimetype || '';
    const name = sanitized || 'attachment';

    if (!isAllowedUploadType(name, mime, { allowDocx: false })) {
      jsonError(
        res,
        req,
        400,
        'Непідтримуваний формат. Дозволено: PDF, XLSX, TXT, MD'
      );
      return;
    }

    const buffer = await fs.promises.readFile(safeFilePath);
    const text = (await extractTextOffThread(buffer, mime, name)).trim();
    if (!text) {
      jsonError(res, req, 400, 'Не вдалося витягти текст із файлу');
      return;
    }

    let content = text;
    let truncated = false;
    if (content.length > MAX_ATTACHMENT_CHARS) {
      content = content.slice(0, MAX_ATTACHMENT_CHARS);
      truncated = true;
    }

    res.json({
      filename: name,
      chars: content.length,
      extractedChars: content.length,
      truncated,
      content,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`POST /chat/attachments error: ${message}`);
    jsonError(res, req, 500, 'Failed to process attachment');
  } finally {
    try {
      if (safeFilePath.startsWith(rootPrefix)) {
        await fs.promises.unlink(safeFilePath);
      }
    } catch (cleanupErr: unknown) {
      const code = (cleanupErr as NodeJS.ErrnoException)?.code;
      // ENOENT = already cleaned; other codes mean a leaked temp file.
      if (code !== 'ENOENT') {
        const message =
          cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        logger.warn(
          `chat attachment temp cleanup failed path=${safeFilePath}: ${message}`
        );
      }
    }
  }
}
