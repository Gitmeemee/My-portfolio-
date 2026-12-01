'use client';

import type { AdminStatus, Media, UploadStorage } from '@/lib/types';
import { uploadLimit, uploadLimitLabel, type UploadPurpose } from '@/lib/upload-policy';
import { assertCloudinaryAsset, assertCloudinaryRefresh, cloudinaryChunkRanges, cloudinaryChunkSize, cloudinaryProgress, cloudinarySignatureNeedsRefresh, type CloudinaryUploadSignature } from '@/lib/cloudinary-upload';

export async function adminRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: { ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || body.message || (response.status === 401 ? 'Your session has ended. Sign in again to continue.' : 'This change could not be saved. Please try again.'));
  }
  return body as T;
}

export type { UploadPurpose } from '@/lib/upload-policy';

export function getUploadStorage(status: AdminStatus): UploadStorage {
  if (status.storage && ['blob', 'cloudinary', 'local', 'unconfigured'].includes(status.storage)) return status.storage;
  return status.cloudinary ? 'cloudinary' : status.mode === 'local' ? 'local' : 'unconfigured';
}

export function validateFile(file: File, purpose: UploadPurpose, storage: UploadStorage = 'blob', accountLimit?: number): void {
  const types: Record<UploadPurpose, string[]> = {
    video: ['video/mp4'], image: ['image/jpeg', 'image/png', 'image/webp'], thumbnail: ['image/jpeg', 'image/png', 'image/webp'],
    photo: ['image/jpeg', 'image/png', 'image/webp'], cv: ['application/pdf'],
  };
  const maximum = uploadLimit(purpose, storage, accountLimit);
  if (!types[purpose].includes(file.type)) throw new Error(purpose === 'video' ? 'Choose an MP4 video.' : purpose === 'cv' ? 'Choose a PDF document.' : 'Choose a JPG, PNG or WebP image.');
  if (file.size > maximum) throw new Error(`Choose a file up to ${uploadLimitLabel(purpose, storage, accountLimit)}.`);
  if (file.size === 0) throw new Error('This file is empty. Choose another file.');
}

function xhrUpload(url: string, data: FormData, progress: (value: number) => void, direct: boolean, signal?: AbortSignal, headers: Record<string, string> = {}): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Upload cancelled.', 'AbortError')); return; }
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const cleanup = () => signal?.removeEventListener('abort', abort);
    signal?.addEventListener('abort', abort, { once: true });
    xhr.open('POST', url);
    Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, value));
    xhr.withCredentials = !direct;
    xhr.timeout = 15 * 60 * 1000;
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)); };
    xhr.onerror = () => { cleanup(); reject(new Error('The upload was interrupted. Check your connection and try again.')); };
    xhr.ontimeout = () => { cleanup(); reject(new Error('The upload timed out. Try again on a stronger connection.')); };
    xhr.onabort = () => { cleanup(); reject(new DOMException('Upload cancelled.', 'AbortError')); };
    xhr.onload = () => {
      cleanup();
      let body: Record<string, unknown>;
      try { body = JSON.parse(xhr.responseText); } catch { reject(new Error('The upload service returned an invalid response.')); return; }
      if (xhr.status < 200 || xhr.status >= 300) {
        const error = body.error;
        reject(new Error(typeof error === 'string' ? error : (error && typeof error === 'object' && 'message' in error) ? String(error.message) : 'The file could not be uploaded. Please try again.'));
      } else resolve(body);
    };
    xhr.send(data);
  });
}

export async function uploadFile(file: File, purpose: UploadPurpose, storage: UploadStorage, progress: (value: number) => void, signal?: AbortSignal, accountLimit?: number): Promise<Media> {
  validateFile(file, purpose, storage, accountLimit);
  if (signal?.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
  if (storage === 'unconfigured') throw new Error('File uploads are not connected yet. Complete the storage setup or use a YouTube or Vimeo link.');
  if (storage === 'blob') {
    const intent = await adminRequest<{ pathname: string; protocol: 'legacy' | 'presigned' }>('/api/admin/upload/blob/sign', {
      method: 'POST', body: JSON.stringify({ purpose, filename: file.name, size: file.size, mime: file.type }), signal,
    });
    if (!intent.pathname || typeof intent.pathname !== 'string') throw new Error('The upload could not be prepared. Please try again.');
    const client = await import('@vercel/blob/client');
    if (signal?.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
    if (!['legacy', 'presigned'].includes(intent.protocol)) throw new Error('The upload service could not be verified.');
    const upload = intent.protocol === 'legacy' ? client.upload : client.uploadPresigned;
    await upload(intent.pathname, file, {
      access: 'private', handleUploadUrl: '/api/admin/upload/blob/token', multipart: true,
      contentType: file.type, abortSignal: signal,
      clientPayload: JSON.stringify({ purpose, size: file.size, mime: file.type }),
      onUploadProgress: event => progress(Math.round(Math.min(100, Math.max(0, event.percentage)))),
    });
    const completed = await adminRequest<{ media: Media }>('/api/admin/upload/blob/complete', {
      method: 'POST', body: JSON.stringify({ pathname: intent.pathname, purpose }), signal,
    });
    if (!completed.media || typeof completed.media !== 'object') throw new Error('The file was uploaded, but its details could not be confirmed. Please try again.');
    return completed.media;
  }
  if (storage === 'local') {
    const data = new FormData();
    data.set('purpose', purpose); data.set('file', file);
    const result = await xhrUpload('/api/admin/upload', data, progress, false, signal);
    if (!result.media || typeof result.media !== 'object') throw new Error('The file was uploaded, but its details could not be confirmed. Please try again.');
    return result.media as Media;
  }
  if (storage !== 'cloudinary') throw new Error('File uploads are not connected yet. Complete the storage setup before adding files.');
  const uploadDetails = { purpose, filename: file.name, size: file.size, mime: file.type };
  let signature = await adminRequest<CloudinaryUploadSignature>('/api/admin/upload/sign', {
    method: 'POST', body: JSON.stringify(uploadDetails), signal,
  });
  const originalSignature = signature;
  let signedAt = Date.now();
  if (!Number.isSafeInteger(signature.maxBytes) || signature.maxBytes <= 0) throw new Error('The Cloudinary account upload limit could not be confirmed. Please try again.');
  if (file.size > signature.maxBytes) throw new Error(`Your Cloudinary account currently accepts ${purpose === 'video' ? 'videos' : 'files'} up to ${Math.floor(signature.maxBytes / 1024 / 1024)} MB. Choose a smaller file. Chunked uploads do not increase the account limit.`);
  if (signal?.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
  let result: Record<string, unknown>;
  const chunkSize = purpose === 'video' ? cloudinaryChunkSize(signature.chunkSize) : 0;
  if (purpose === 'video' && file.size > chunkSize) {
    const uploadId = signature.uploadId || crypto.randomUUID();
    result = {};
    for (const chunk of cloudinaryChunkRanges(file.size, chunkSize)) {
      if (signal?.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
      if (cloudinarySignatureNeedsRefresh(signature, signedAt)) {
        const refreshed = await adminRequest<CloudinaryUploadSignature>('/api/admin/upload/sign', {
          method: 'POST', body: JSON.stringify({ ...uploadDetails, uploadId: originalSignature.uploadId }), signal,
        });
        assertCloudinaryRefresh(originalSignature, refreshed);
        if (typeof refreshed.expiresAt === 'number' && (!Number.isFinite(refreshed.expiresAt) || refreshed.expiresAt <= Date.now())) throw new Error('Cloudinary could not refresh the upload signature. Please try again.');
        signature = refreshed; signedAt = Date.now();
      }
      const data = new FormData();
      Object.entries(signature.params).forEach(([key, value]) => data.set(key, String(value)));
      data.set('file', file.slice(chunk.start, chunk.end, file.type), file.name);
      result = await xhrUpload(signature.url, data, value => progress(cloudinaryProgress(chunk.start, chunk.end, file.size, value)), true, signal, {
        'X-Unique-Upload-Id': uploadId, 'Content-Range': chunk.header,
      });
      if (chunk.end < file.size && result.done !== false) throw new Error('Cloudinary did not acknowledge the video chunk. Please try again.');
    }
    assertCloudinaryAsset(result, signature.params.public_id, signature.resourceType, true);
  } else {
    // A one-request video uses Cloudinary's regular upload response, without a chunk completion flag.
    const data = new FormData();
    Object.entries(signature.params).forEach(([key, value]) => data.set(key, String(value)));
    data.set('file', file);
    result = await xhrUpload(signature.url, data, progress, true, signal);
    assertCloudinaryAsset(result, signature.params.public_id, signature.resourceType, false);
  }
  if (signal?.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
  const completed = await adminRequest<{ media: Media }>('/api/admin/upload/complete', { method: 'POST', body: JSON.stringify({ purpose, result, ...(originalSignature.uploadId ? { uploadId: originalSignature.uploadId } : {}) }), signal });
  if (!completed.media || typeof completed.media !== 'object') throw new Error('The file was uploaded, but its details could not be confirmed. Please try again.');
  return completed.media;
}
