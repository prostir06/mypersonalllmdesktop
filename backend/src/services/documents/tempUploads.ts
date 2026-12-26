const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
import logger from '../../logger';

export const UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');
export const UPLOADS_PREFIX = UPLOADS_DIR.endsWith(path.sep)
  ? UPLOADS_DIR
  : `${UPLOADS_DIR}${path.sep}`;
export const UPLOADS_PREFIX_NORM =
  process.platform === 'win32' ? UPLOADS_PREFIX.toLowerCase() : UPLOADS_PREFIX;

export function normalizeUploadPathForCheck(resolved: string): string {
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

async function ensureUploadsDir(): Promise<void> {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function writeTempUpload(buffer: Buffer): Promise<string> {
  await ensureUploadsDir();
  const tempPath = path.join(UPLOADS_DIR, `pending-${randomUUID()}`);
  await fs.writeFile(tempPath, buffer);
  return tempPath;
}

export async function deleteTempUpload(tempPath: string | null): Promise<void> {
  if (!tempPath) return;
  const resolved = path.resolve(tempPath);
  if (!normalizeUploadPathForCheck(resolved).startsWith(UPLOADS_PREFIX_NORM)) {
    logger.warn(`Refusing to delete temp upload outside uploads dir: ${tempPath}`);
    return;
  }
  try {
    await fs.unlink(resolved);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== 'ENOENT') {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn(`Failed to delete temp upload ${tempPath}: ${message}`);
    }
  }
}
