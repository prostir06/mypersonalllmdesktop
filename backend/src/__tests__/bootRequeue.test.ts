jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    document: {
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

jest.mock('../utils/documentJobQueue', () => ({
  enqueueDocumentJob: jest.fn((job: () => void) => {
    void job();
  }),
}));

jest.mock('../services/DocumentService', () => ({
  __esModule: true,
  default: {
    finalizeUpload: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../services/documents/indexingWatchdog', () => ({
  failStalePendingDocuments: jest.fn().mockResolvedValue(1),
  getIndexingStaleMs: jest.fn().mockReturnValue(600_000),
}));

jest.mock('../logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
}));

jest.mock('fs/promises', () => ({
  access: jest.fn(),
}));

import fs from 'fs/promises';
import path from 'path';
import prisma from '../config/prisma';
import logger from '../logger';
import DocumentService from '../services/DocumentService';
import { enqueueDocumentJob } from '../utils/documentJobQueue';
import { requeueOrFailStaleOnBoot } from '../services/documents/bootRequeue';
import { UPLOADS_DIR } from '../services/documents/tempUploads';

const mockedPrisma = prisma as unknown as {
  document: {
    findMany: jest.Mock;
    update: jest.Mock;
  };
};

describe('requeueOrFailStaleOnBoot', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPrisma.document.update.mockResolvedValue({});
  });

  it('requeues pending with staging file and fails missing staging', async () => {
    const fileA = path.join(UPLOADS_DIR, 'a.txt');
    const fileMissing = path.join(UPLOADS_DIR, 'missing.txt');
    mockedPrisma.document.findMany.mockResolvedValue([
      {
        id: 1,
        userId: 9,
        filename: 'a.txt',
        fileType: 'text/plain',
        fileSize: 10,
        stagingPath: fileA,
      },
      {
        id: 2,
        userId: 9,
        filename: 'b.txt',
        fileType: 'text/plain',
        fileSize: 10,
        stagingPath: fileMissing,
      },
    ]);
    const missing = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    (fs.access as jest.Mock)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(missing);

    const result = await requeueOrFailStaleOnBoot(1_700_000_000_000);

    expect(result).toEqual({ requeued: 1, failed: 1, staleFailed: 1 });
    expect(enqueueDocumentJob).toHaveBeenCalledTimes(1);
    expect(DocumentService.finalizeUpload).toHaveBeenCalledWith(
      1,
      9,
      expect.objectContaining({ originalname: 'a.txt' }),
      fileA
    );
    expect(mockedPrisma.document.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 2 },
        data: expect.objectContaining({
          status: 'failed',
          failureReason: 'Файл індексації відсутній після перезапуску',
        }),
      })
    );
  });

  it('keeps a non-missing staging error in the log and the failure reason', async () => {
    mockedPrisma.document.findMany.mockResolvedValue([
      {
        id: 3,
        userId: 9,
        filename: 'c.txt',
        fileType: 'text/plain',
        fileSize: 10,
        stagingPath: path.join(UPLOADS_DIR, 'locked.txt'),
      },
    ]);
    (fs.access as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('EACCES'), { code: 'EACCES' })
    );

    const result = await requeueOrFailStaleOnBoot(1_700_000_000_000);

    expect(result.failed).toBe(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('EACCES')
    );
    expect(mockedPrisma.document.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 3 },
        data: expect.objectContaining({
          status: 'failed',
          failureReason: 'EACCES',
        }),
      })
    );
  });

  it('does not count full queue rejections as requeued and continues past per-doc update errors', async () => {
    const queue = require('../utils/documentJobQueue');
    mockedPrisma.document.findMany.mockResolvedValueOnce([
      {
        id: 10,
        userId: 1,
        filename: 'missing.txt',
        fileType: 'text/plain',
        fileSize: 5,
        stagingPath: null,
      },
      {
        id: 11,
        userId: 1,
        filename: 'queued.txt',
        fileType: 'text/plain',
        fileSize: 5,
        stagingPath: path.join(UPLOADS_DIR, 'queued.txt'),
      },
    ]);
    mockedPrisma.document.update.mockRejectedValueOnce(new Error('DB write error'));
    (fs.access as jest.Mock).mockResolvedValueOnce(undefined);
    (queue.enqueueDocumentJob as jest.Mock).mockReturnValueOnce(false);

    const result = await requeueOrFailStaleOnBoot(1_700_000_000_000);

    expect(result.requeued).toBe(0);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Boot requeue skipped id=10')
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Boot requeue queue full, deferred id=11')
    );
  });

  it('refuses stagingPath outside uploads directory without calling fs.access', async () => {
    mockedPrisma.document.findMany.mockResolvedValueOnce([
      {
        id: 12,
        userId: 1,
        filename: 'escape.txt',
        fileType: 'text/plain',
        fileSize: 5,
        stagingPath: '../etc/passwd',
      },
    ]);

    const result = await requeueOrFailStaleOnBoot(1_700_000_000_000);

    expect(result.failed).toBe(1);
    expect(fs.access).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Boot requeue refused staging path outside uploads dir')
    );
  });
});
