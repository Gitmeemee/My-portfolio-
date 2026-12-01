import type { UploadStorage } from './types';

const MB = 1024 * 1024;
export const uploadLimits = { video: 500 * MB, image: 10 * MB, thumbnail: 10 * MB, photo: 10 * MB, cv: 10 * MB };
export type UploadPurpose = keyof typeof uploadLimits;
export type UploadLimits = Record<UploadPurpose, number>;

export function uploadLimit(purpose: UploadPurpose, storage: UploadStorage = 'blob', accountLimit?: number): number {
  if (storage === 'cloudinary') {
    const fallback = purpose === 'video' ? 100 * MB : uploadLimits[purpose];
    return Number.isSafeInteger(accountLimit) && accountLimit! > 0 ? Math.min(uploadLimits[purpose], accountLimit!) : fallback;
  }
  return purpose === 'video' && storage === 'local' ? 100 * MB : uploadLimits[purpose];
}

export function uploadLimitLabel(purpose: UploadPurpose, storage: UploadStorage = 'blob', accountLimit?: number): string {
  const size = uploadLimit(purpose, storage, accountLimit);
  return `${Math.floor(size / MB * 10) / 10} MB`;
}
