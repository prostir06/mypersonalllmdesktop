import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { getMaxUploadBytes } from '../utils/fileMagic';
import { decodeMulterFilename } from '../utils/multerFilename';

const ALLOWED_EXT = new Set(['pdf', 'docx', 'xlsx', 'txt', 'md']);

function stripControlChars(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) continue;
    out += value[i];
  }
  return out;
}

export function sanitizeUploadFilename(originalname: string): string {
  const decoded = decodeMulterFilename(originalname) ?? '';
  const normalized = decoded.replace(/\\/g, '/');
  const base = path.posix.basename(normalized);
  const cleaned = stripControlChars(base).trim();
  if (cleaned === '.' || cleaned === '..') return '';
  return cleaned;
}

export function isAllowedUploadType(
  originalname: string,
  mimetype: string,
  opts?: { allowDocx?: boolean }
): boolean {
  const allowDocx = opts?.allowDocx ?? true;
  const safeName = sanitizeUploadFilename(originalname || '');
  const ext = path.posix.extname(safeName).toLowerCase();
  const mime = (mimetype || '').split(';')[0].trim().toLowerCase();

  switch (ext) {
    case '.pdf':
      return mime === 'application/pdf';
    case '.docx':
      return (
        allowDocx &&
        mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
    case '.xlsx':
      return mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.txt':
      return mime === 'text/plain' || mime === 'application/octet-stream';
    case '.md':
      return (
        mime === 'text/markdown' ||
        mime === 'text/x-markdown' ||
        mime === 'text/plain' ||
        mime === 'application/octet-stream'
      );
    default:
      return false;
  }
}

export function storedFilename(originalname: string): string {
  const raw = sanitizeUploadFilename(originalname);
  const ext = (raw.match(/\.([A-Za-z0-9]+)$/)?.[1] || '').toLowerCase();
  const safeExt = ALLOWED_EXT.has(ext) ? ext : 'bin';
  return `${randomUUID()}.${safeExt}`;
}

const multer = require('multer');

export type UploadMiddlewareOptions = {
  /** Subfolder under backend/uploads (e.g. `chat-temp`). */
  subdirectory?: string;
  /** Reject unsupported MIME/extensions (documents + chat attachments). */
  applyTypeFilter?: boolean;
};

type MulterFile = { mimetype: string; originalname: string };
type MulterCb = (error: Error | null, value?: boolean | string) => void;

export function getUploadsDir(subdirectory?: string): string {
  const parts = [path.resolve(__dirname, '..', '..', 'uploads')];
  if (subdirectory) parts.push(subdirectory);
  const uploadsDir = path.join(...parts);
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  return uploadsDir;
}

export function createUploadMiddleware(options: UploadMiddlewareOptions = {}) {
  const { subdirectory, applyTypeFilter = false } = options;
  const uploadsDir = getUploadsDir(subdirectory);

  const storage = multer.diskStorage({
    destination: (
      _req: unknown,
      _file: unknown,
      cb: (err: Error | null, dest: string) => void
    ) => {
      cb(null, uploadsDir);
    },
    filename: (
      _req: unknown,
      file: { originalname: string },
      cb: (err: Error | null, name: string) => void
    ) => {
      if (file.originalname) {
        file.originalname = sanitizeUploadFilename(file.originalname);
      }
      cb(null, storedFilename(file.originalname));
    },
  });

  return multer({
    storage,
    limits: { fileSize: getMaxUploadBytes() },
    fileFilter: applyTypeFilter
      ? (_req: unknown, file: MulterFile, cb: MulterCb) => {
          try {
            if (file.originalname) {
              file.originalname = sanitizeUploadFilename(file.originalname);
            }
            if (isAllowedUploadType(file.originalname || '', file.mimetype || '')) {
              cb(null, true);
            } else {
              const err = Object.assign(
                new Error(
                  'Непідтримуваний формат файлу. Дозволено: PDF, DOCX, XLSX, TXT, MD'
                ),
                { statusCode: 400 }
              );
              cb(err);
            }
          } catch (error: unknown) {
            const message =
              error instanceof Error ? error.message : String(error);
            const err = Object.assign(
              new Error(`Помилка при перевірці файлу: ${message}`),
              { statusCode: 400 }
            );
            cb(err);
          }
        }
      : undefined,
  });
}
