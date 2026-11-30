import { z } from 'zod';
import { HttpError } from './http';
import { checkMagic, mimeTypes, uploadLimits, validateFile, type Purpose } from './uploads';

export const blobUploadRequestSchema = z.object({
  purpose: z.enum(['video', 'image', 'thumbnail', 'photo', 'cv']),
  filename: z.string().min(1).max(240), size: z.number().int().positive(), mime: z.string().min(1).max(100)
}).strict();
export type BlobUploadRequest = z.infer<typeof blobUploadRequestSchema>;
const destination = /^utibe-portfolio\/(video|image|thumbnail|photo|cv)\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.(mp4|jpg|jpeg|png|webp|pdf)$/;

export function parseBlobPath(pathname: unknown): { purpose: Purpose; id: string; extension: string } {
  if (typeof pathname !== 'string') throw new HttpError(400, 'The upload destination is invalid.');
  const match = destination.exec(pathname);
  if (!match) throw new HttpError(400, 'The upload destination is invalid.');
  const purpose = match[1] as Purpose;
  // Reuse the same purpose, extension and MIME restrictions as every other uploader.
  const mime = match[3] === 'mp4' ? 'video/mp4' : match[3] === 'pdf' ? 'application/pdf' : `image/${match[3] === 'jpg' ? 'jpeg' : match[3]}`;
  validateFile(purpose, pathname, 1, mime);
  return { purpose, id: match[2], extension: match[3] };
}

export function validateBlobRequest(value: unknown): BlobUploadRequest {
  const parsed = blobUploadRequestSchema.parse(value);
  validateFile(parsed.purpose, parsed.filename, parsed.size, parsed.mime);
  return parsed;
}

export function assertBlobFile(purpose: Purpose, pathname: string, expected: { size: number; mime: string }, actual: { size: number; contentType: string }) {
  const parsed = parseBlobPath(pathname);
  if (parsed.purpose !== purpose || actual.size !== expected.size || actual.contentType !== expected.mime) throw new HttpError(400, 'The uploaded file does not match the selected file. Please upload it again.');
  validateFile(purpose, pathname, actual.size, actual.contentType);
}

export function checkBlobMagic(purpose: Purpose, mime: string, bytes: Uint8Array) {
  checkMagic(purpose, bytes);
  if (purpose === 'video' || purpose === 'cv') return;
  const data = Buffer.from(bytes);
  const detected = data.subarray(0, 3).equals(Buffer.from([255,216,255])) ? 'image/jpeg'
    : data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png'
    : data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp' : '';
  if (detected !== mime) throw new HttpError(400, 'The image contents do not match its file type.');
}

export function blobUploadConstraints(purpose: Purpose, validUntil: number) {
  return { allowedContentTypes: mimeTypes[purpose], maximumSizeInBytes: uploadLimits[purpose], validUntil, addRandomSuffix: false, allowOverwrite: false };
}

export type ByteRange = { start: number; end: number };
export function parseByteRange(value: string | null, size: number): ByteRange | null {
  if (!Number.isSafeInteger(size) || size <= 0) throw new HttpError(416, 'The media range is invalid.');
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) throw new HttpError(416, 'The media range is invalid.');
  let start = 0; let end = size - 1;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) throw new HttpError(416, 'The media range is invalid.');
    start = Math.max(0, size - suffix);
  } else {
    start = Number(match[1]);
    if (match[2]) { const requestedEnd = Number(match[2]); if (!Number.isSafeInteger(requestedEnd)) throw new HttpError(416, 'The media range is invalid.'); end = Math.min(requestedEnd, size - 1); }
  }
  if (!Number.isSafeInteger(start) || start < 0 || start >= size || start > end) throw new HttpError(416, 'The media range is invalid.');
  return { start, end };
}
