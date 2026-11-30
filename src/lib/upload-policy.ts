import type { UploadStorage } from './types';

const MB = 1024 * 1024;
export const uploadLimits = { video: 500 * MB, image: 10 * MB, thumbnail: 10 * MB, photo: 10 * MB, cv: 10 * MB };
export type UploadPurpose = keyof typeof uploadLimits;

export function uploadLimit(purpose: UploadPurpose, storage: UploadStorage = 'blob'): number {
  // Large videos use Blob's direct multipart upload. The other uploaders use
  // single requests, so preserve their existing request-size limit.
  return purpose === 'video' && (storage === 'local' || storage === 'cloudinary') ? 100 * MB : uploadLimits[purpose];
}

export function uploadLimitLabel(purpose: UploadPurpose, storage: UploadStorage = 'blob'): string {
  const size = uploadLimit(purpose, storage);
  return `${size / MB} MB`;
}
