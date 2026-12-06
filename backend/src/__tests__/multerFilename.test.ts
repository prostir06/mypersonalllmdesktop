import { decodeMulterFilename } from '../utils/multerFilename';
import { isAllowedUploadType, sanitizeUploadFilename } from '../middleware/upload';

describe('decodeMulterFilename', () => {
  it('keeps already-correct UTF-8 Cyrillic filenames', () => {
    expect(decodeMulterFilename('звіт.pdf')).toBe('звіт.pdf');
  });

  it('recovers latin1-mojibake filenames into UTF-8', () => {
    const mojibake = Buffer.from('звіт.pdf', 'utf8').toString('latin1');
    expect(decodeMulterFilename(mojibake)).toBe('звіт.pdf');
  });

  it('returns empty/undefined names unchanged', () => {
    expect(decodeMulterFilename('')).toBe('');
    expect(decodeMulterFilename(undefined)).toBeUndefined();
  });

  it('keeps already-correct accented Latin filenames', () => {
    expect(decodeMulterFilename('café.pdf')).toBe('café.pdf');
    expect(decodeMulterFilename('señor.txt')).toBe('señor.txt');
  });
});

describe('sanitizeUploadFilename & isAllowedUploadType', () => {
  it('normalizes backslashes, strips path segments, and removes control chars', () => {
    expect(sanitizeUploadFilename('..\\..\\secret\\звіт\u0000\r\n.pdf')).toBe('звіт.pdf');
    expect(sanitizeUploadFilename('/etc/passwd/notes\u001f.txt')).toBe('notes.txt');
    expect(sanitizeUploadFilename('..')).toBe('');
  });

  it('requires both allowed extension and matching MIME type', () => {
    expect(isAllowedUploadType('doc.pdf', 'application/pdf')).toBe(true);
    expect(
      isAllowedUploadType(
        'report.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      )
    ).toBe(true);
    expect(
      isAllowedUploadType(
        'report.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        { allowDocx: false }
      )
    ).toBe(false);
    expect(isAllowedUploadType('evil.exe', 'text/plain')).toBe(false);
    expect(isAllowedUploadType('spoof.pdf', 'text/html')).toBe(false);
    expect(isAllowedUploadType('spoof.pdf', 'application/octet-stream')).toBe(false);
    expect(isAllowedUploadType('readme.md', 'application/octet-stream')).toBe(true);
    expect(isAllowedUploadType('notes.txt', 'application/octet-stream')).toBe(true);
    expect(isAllowedUploadType('evil.bin', 'application/octet-stream')).toBe(false);
  });
});
