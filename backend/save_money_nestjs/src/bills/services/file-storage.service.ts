import {
  Injectable,
  UnsupportedMediaTypeException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { join } from 'path';
import { existsSync, mkdirSync, unlinkSync, writeFileSync, createReadStream, ReadStream } from 'fs';
import { randomUUID } from 'crypto';

/** Allowed MIME types for uploaded bill documents. */
const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
]);

/** Allowed file extensions (must match one of the MIME types above). */
const ALLOWED_EXT = new Set(['pdf', 'jpg', 'jpeg', 'png', 'gif']);

/** 10 MB hard cap per file. */
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Magic-byte signatures for each allowed file type.
 * Checking actual bytes prevents clients from spoofing Content-Type.
 */
const MAGIC_BYTES: Array<{ mime: string; bytes: number[]; offset?: number }> = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },           // %PDF
  { mime: 'image/jpeg',      bytes: [0xff, 0xd8, 0xff] },                  // JPEG
  { mime: 'image/png',       bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }, // PNG
  { mime: 'image/gif',       bytes: [0x47, 0x49, 0x46, 0x38] },            // GIF87a / GIF89a
];

function detectMimeFromBuffer(buffer: Buffer): string | null {
  for (const sig of MAGIC_BYTES) {
    const offset = sig.offset ?? 0;
    const slice = buffer.slice(offset, offset + sig.bytes.length);
    if (sig.bytes.every((b, i) => slice[i] === b)) return sig.mime;
  }
  return null;
}

/**
 * FileStorageService — owns all filesystem operations for bill documents.
 *
 * Keeping storage logic here (instead of in BillsService) means the entire
 * implementation can be swapped to a cloud provider (e.g. Cloudflare R2) by
 * only rewriting this class — the controller and BillsService stay unchanged.
 */
@Injectable()
export class FileStorageService {
  /** Absolute path to the uploads directory — <project-root>/uploads/bills */
  private readonly uploadDir: string;

  constructor() {
    this.uploadDir = join(process.cwd(), 'uploads', 'bills');
    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /**
   * Validate, write the file to disk, and return the generated filename.
   * The caller is responsible for persisting `storedName` in the DB.
   */
  store(file: Express.Multer.File): { storedName: string } {
    this.validate(file);

    // Extract extension from originalname and validate against allowlist
    const rawExt = (file.originalname.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = ALLOWED_EXT.has(rawExt) ? rawExt : 'bin';
    const storedName = `${randomUUID()}.${ext}`;
    writeFileSync(join(this.uploadDir, storedName), file.buffer);
    return { storedName };
  }

  /** Delete a previously stored file. Silently ignored if already absent. */
  delete(storedName: string): void {
    const target = join(this.uploadDir, storedName);
    if (existsSync(target)) unlinkSync(target);
  }

  /** Open a read-stream for a stored file (used to stream HTTP responses). */
  createStream(storedName: string): ReadStream {
    return createReadStream(join(this.uploadDir, storedName));
  }

  /**
   * Returns a safe RFC 5987-encoded filename for use in Content-Disposition headers.
   * Removes characters that could break HTTP headers or enable header injection.
   */
  sanitizeFilename(name: string): string {
    return encodeURIComponent(name.replace(/["\\\r\n]/g, ''));
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private validate(file: Express.Multer.File): void {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        `File type "${file.mimetype}" is not allowed. Accepted: PDF, JPEG, PNG, GIF.`,
      );
    }
    if (file.size > MAX_BYTES) {
      throw new PayloadTooLargeException(
        `File "${file.originalname}" exceeds the 10 MB limit (got ${(file.size / 1_048_576).toFixed(1)} MB).`,
      );
    }
    // Verify actual file bytes match declared MIME (prevents Content-Type spoofing)
    const detectedMime = detectMimeFromBuffer(file.buffer);
    if (!detectedMime) {
      throw new UnsupportedMediaTypeException(
        'File content does not match any allowed type (PDF, JPEG, PNG, GIF).',
      );
    }
    const normalise = (m: string) => (m === 'image/jpg' ? 'image/jpeg' : m);
    if (normalise(detectedMime) !== normalise(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        `File content type (${detectedMime}) does not match declared Content-Type (${file.mimetype}).`,
      );
    }
  }
}
