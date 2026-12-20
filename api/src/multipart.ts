import Busboy from 'busboy';
import type { VercelRequest } from '@vercel/node';

export interface MultipartFile {
  fieldName: string;
  filename: string;
  mimeType: string;
  encoding: string;
  size: number;
  buffer: Buffer;
}

export interface MultipartResult {
  fields: Record<string, string>;
  files: Record<string, MultipartFile>;
}

export interface MultipartOptions {
  /** Per-file byte cap (enforced mid-stream). Defaults to 8MB. */
  maxFileBytes?: number;
  /** Maximum number of files. Defaults to 5. */
  maxFiles?: number;
  /** Maximum number of fields. Defaults to 50. */
  maxFields?: number;
  /** Maximum bytes per field value. Defaults to 1MB. */
  maxFieldBytes?: number;
  /** When set, files with any other MIME type are rejected. Defaults to null (allow all). */
  allowedMimeTypes?: string[] | null;
}

const DEFAULT_MAX_FILE_BYTES = 8 * 1024 * 1024;
const DEFAULT_MAX_FILES = 5;
const DEFAULT_MAX_FIELDS = 50;
const DEFAULT_MAX_FIELD_BYTES = 1024 * 1024;

export async function parseMultipart(req: VercelRequest, opts: MultipartOptions = {}): Promise<MultipartResult> {
  const maxFileBytes = opts.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxFiles = opts.maxFiles ?? DEFAULT_MAX_FILES;
  const maxFields = opts.maxFields ?? DEFAULT_MAX_FIELDS;
  const maxFieldBytes = opts.maxFieldBytes ?? DEFAULT_MAX_FIELD_BYTES;
  const allowedMimeTypes = opts.allowedMimeTypes ?? null;

  return await new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err: Error) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };
    const done = (value: MultipartResult) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };

    const contentType = req.headers['content-type'];
    if (!contentType) {
      reject(new Error('Missing content-type header'));
      return;
    }

    const bb = Busboy({
      headers: req.headers as Record<string, string>,
      limits: {
        fileSize: maxFileBytes,
        files: maxFiles,
        fields: maxFields,
        fieldNameSize: 100,
        fieldSize: maxFieldBytes,
      },
    });
    const fields: Record<string, string> = {};
    const files: Record<string, MultipartFile> = {};

    bb.on('field', (name, value) => {
      fields[name] = value;
    });

    bb.on('file', (name, stream, info) => {
      const mimeType = info.mimeType || '';
      if (allowedMimeTypes && !allowedMimeTypes.includes(mimeType)) {
        stream.resume();
        fail(new Error(`File type ${mimeType || 'unknown'} is not allowed`));
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      let truncated = false;
      stream.on('limit', () => {
        truncated = true;
        stream.resume();
        fail(new Error(`File ${name} exceeds the ${maxFileBytes} byte limit`));
      });
      stream.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
        size += chunk.length;
      });
      stream.on('end', () => {
        if (truncated) return;
        files[name] = {
          fieldName: name,
          filename: info.filename || '',
          mimeType,
          encoding: info.encoding || '',
          size,
          buffer: Buffer.concat(chunks),
        };
      });
    });

    bb.on('filesLimit', () => fail(new Error(`Too many files (max ${maxFiles})`)));
    bb.on('fieldsLimit', () => fail(new Error(`Too many fields (max ${maxFields})`)));
    bb.on('error', (err) => fail(err instanceof Error ? err : new Error('Failed to parse upload')));
    bb.on('finish', () => done({ fields, files }));

    (req as unknown as NodeJS.ReadableStream).pipe(bb);
  });
}
