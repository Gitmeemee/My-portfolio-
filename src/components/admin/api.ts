'use client';

import type { Media } from '@/lib/types';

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

export type UploadPurpose = 'video' | 'image' | 'thumbnail' | 'photo' | 'cv';

export function validateFile(file: File, purpose: UploadPurpose): void {
  const types: Record<UploadPurpose, string[]> = {
    video: ['video/mp4'], image: ['image/jpeg', 'image/png', 'image/webp'], thumbnail: ['image/jpeg', 'image/png', 'image/webp'],
    photo: ['image/jpeg', 'image/png', 'image/webp'], cv: ['application/pdf'],
  };
  const maximum = (purpose === 'video' ? 100 : 10) * 1024 * 1024;
  if (!types[purpose].includes(file.type)) throw new Error(purpose === 'video' ? 'Choose an MP4 video.' : purpose === 'cv' ? 'Choose a PDF document.' : 'Choose a JPG, PNG or WebP image.');
  if (file.size > maximum) throw new Error(`Choose a file smaller than ${purpose === 'video' ? '100' : '10'} MB.`);
  if (file.size === 0) throw new Error('This file is empty. Choose another file.');
}

function xhrUpload(url: string, data: FormData, progress: (value: number) => void, direct: boolean, signal?: AbortSignal): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Upload cancelled.', 'AbortError')); return; }
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const cleanup = () => signal?.removeEventListener('abort', abort);
    signal?.addEventListener('abort', abort, { once: true });
    xhr.open('POST', url);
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

export async function uploadFile(file: File, purpose: UploadPurpose, cloudinary: boolean, progress: (value: number) => void, signal?: AbortSignal): Promise<Media> {
  validateFile(file, purpose);
  if (!cloudinary) {
    const data = new FormData();
    data.set('purpose', purpose); data.set('file', file);
    const result = await xhrUpload('/api/admin/upload', data, progress, false, signal);
    if (!result.media || typeof result.media !== 'object') throw new Error('The file was uploaded, but its details could not be confirmed. Please try again.');
    return result.media as Media;
  }
  const signature = await adminRequest<{ url: string; params: Record<string, string | number | boolean>; resourceType: string; maxBytes: number }>('/api/admin/upload/sign', {
    method: 'POST', body: JSON.stringify({ purpose, filename: file.name, size: file.size, mime: file.type }), signal,
  });
  if (file.size > signature.maxBytes) throw new Error(`The upload limit is ${Math.floor(signature.maxBytes / 1024 / 1024)} MB.`);
  const data = new FormData();
  Object.entries(signature.params).forEach(([key, value]) => data.set(key, String(value)));
  data.set('file', file);
  const result = await xhrUpload(signature.url, data, progress, true, signal);
  const completed = await adminRequest<{ media: Media }>('/api/admin/upload/complete', { method: 'POST', body: JSON.stringify({ purpose, result }), signal });
  return completed.media;
}
