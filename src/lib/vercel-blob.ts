import 'server-only';
import { randomUUID } from 'node:crypto';
import { get, head } from '@vercel/blob';
import { database, firebaseConfigured } from './firebase-admin';
import { changeLocal, localEnabled, readLocal } from './local-store';
import { getUpload, mediaKey, presentMedia, saveUpload } from './repository';
import { HttpError } from './http';
import { assertBlobFile, checkBlobMagic, parseBlobPath, validateBlobRequest, type BlobUploadRequest } from './blob-validation';
import type { Media } from './types';
import type { Purpose } from './uploads';

export type BlobIntent = BlobUploadRequest & { pathname: string; createdAt: string; validUntil: number };
export function blobUploadProtocol(): 'legacy' | 'presigned' | null {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return 'legacy';
  return process.env.BLOB_STORE_ID && process.env.BLOB_WEBHOOK_PUBLIC_KEY && (process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL) ? 'presigned' : null;
}
export function blobConfigured() {
  return Boolean(blobUploadProtocol());
}
const credentials = () => blobUploadProtocol() === 'legacy' ? { token: process.env.BLOB_READ_WRITE_TOKEN! } : {};
function requireBlob() { if (!blobConfigured()) throw new HttpError(503, 'Private media storage has not been connected yet.'); }

export async function createBlobIntent(value: unknown): Promise<BlobIntent> {
  requireBlob();
  const body = validateBlobRequest(value);
  const id = randomUUID();
  const extension = body.filename.toLowerCase().split('.').pop()!;
  const pathname = `utibe-portfolio/${body.purpose}/${id}.${extension}`;
  parseBlobPath(pathname);
  // Give large videos time to finish over slower connections. Both upload
  // credentials and completion verification use this same bounded deadline.
  const intent: BlobIntent = { ...body, pathname, createdAt: new Date().toISOString(), validUntil: Date.now() + (body.purpose === 'video' ? 4 : 1) * 60 * 60 * 1000 };
  if (firebaseConfigured()) await database().doc(`blobUploadIntents/${id}`).set(intent);
  else if (localEnabled()) await changeLocal<Record<string, BlobIntent>>('blob-upload-intents', () => ({}), data => ({ ...data, [id]: intent }));
  else throw new HttpError(503, 'Connect the portfolio database before uploading.');
  return intent;
}

export async function getBlobIntent(pathname: string): Promise<BlobIntent> {
  requireBlob();
  const { id, purpose } = parseBlobPath(pathname);
  let intent: BlobIntent | undefined;
  if (firebaseConfigured()) {
    const snapshot = await database().doc(`blobUploadIntents/${id}`).get();
    if (snapshot.exists) intent = snapshot.data() as BlobIntent;
  } else if (localEnabled()) intent = (await readLocal<Record<string, BlobIntent>>('blob-upload-intents', () => ({})))[id];
  if (!intent || intent.pathname !== pathname || intent.purpose !== purpose || intent.validUntil <= Date.now()) throw new HttpError(400, 'This upload has expired or could not be verified. Select the file again.');
  return intent;
}

async function firstBytes(pathname: string, size: number, signal?: AbortSignal): Promise<Uint8Array> {
  const result = await get(pathname, { ...credentials(), access: 'private', headers: { Range: `bytes=0-${Math.min(63, size - 1)}` }, abortSignal: signal });
  if (!result || !result.stream) throw new HttpError(400, 'The uploaded file could not be read.');
  const reader = result.stream.getReader();
  const bytes = new Uint8Array(Math.min(64, size));
  let length = 0;
  try {
    while (length < bytes.length) {
      const { value, done } = await reader.read();
      if (done) break;
      const part = value.subarray(0, bytes.length - length);
      bytes.set(part, length); length += part.length;
    }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  return bytes.subarray(0, length);
}

export async function completeBlobUpload(pathname: string, expectedPurpose?: Purpose, signal?: AbortSignal): Promise<Media> {
  requireBlob();
  const { purpose, extension } = parseBlobPath(pathname);
  if (expectedPurpose && purpose !== expectedPurpose) throw new HttpError(400, 'The upload type could not be verified.');
  const candidate: Media = { kind: 'upload', url: '', publicId: pathname, storageProvider: 'blob' };
  const existing = await getUpload(mediaKey(candidate));
  if (existing?.media.storageProvider === 'blob' && existing.media.publicId === pathname && existing.purpose === purpose) return presentMedia(existing.media)!;
  const intent = await getBlobIntent(pathname);
  // The SDK resolves this validated pathname only inside the connected store. No caller URL is fetched.
  const metadata = await head(pathname, { ...credentials(), abortSignal: signal });
  const mime = metadata.contentType.split(';')[0].trim().toLowerCase();
  assertBlobFile(purpose, pathname, { size: intent.size, mime: intent.mime }, { size: metadata.size, contentType: mime });
  const bytes = await firstBytes(pathname, metadata.size, signal);
  checkBlobMagic(purpose, mime, bytes);
  const media: Media = {
    ...candidate, resourceType: purpose === 'video' ? 'video' : purpose === 'cv' ? 'raw' : 'image',
    format: extension, deliveryType: 'authenticated'
  };
  await saveUpload({ media, purpose, mime, bytes: metadata.size, createdAt: new Date().toISOString() });
  return presentMedia(media)!;
}

export async function getPrivateBlob(pathname: string, range: { start: number; end: number } | null, signal?: AbortSignal) {
  requireBlob(); parseBlobPath(pathname);
  return get(pathname, { ...credentials(), access: 'private', ...(range ? { headers: { Range: `bytes=${range.start}-${range.end}` } } : {}), abortSignal: signal });
}
