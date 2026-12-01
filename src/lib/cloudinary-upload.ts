export const DEFAULT_CLOUDINARY_CHUNK_SIZE = 20 * 1024 * 1024;
export type CloudinaryUploadSignature = {
  url: string; params: Record<string, string | number | boolean>; resourceType: string;
  maxBytes: number; chunkSize?: number; uploadId?: string; expiresAt?: number;
};

export function cloudinarySignatureNeedsRefresh(signature: CloudinaryUploadSignature, issuedAt: number, now = Date.now()): boolean {
  if (!signature.uploadId) return false;
  return (typeof signature.expiresAt === 'number' && Number.isFinite(signature.expiresAt) && now >= signature.expiresAt - 5 * 60 * 1000) || now - issuedAt >= 45 * 60 * 1000;
}

export function assertCloudinaryRefresh(original: CloudinaryUploadSignature, refreshed: CloudinaryUploadSignature) {
  if (!original.uploadId || refreshed.uploadId !== original.uploadId || refreshed.url !== original.url || refreshed.resourceType !== original.resourceType ||
      refreshed.maxBytes !== original.maxBytes || refreshed.params?.public_id !== original.params.public_id ||
      refreshed.params?.type !== original.params.type || refreshed.params?.overwrite !== original.params.overwrite ||
      refreshed.params?.allowed_formats !== original.params.allowed_formats) {
    throw new Error('The refreshed upload no longer matches the selected Cloudinary asset. Please start the upload again.');
  }
}

export function cloudinaryChunkSize(value?: number): number {
  const size = value ?? DEFAULT_CLOUDINARY_CHUNK_SIZE;
  if (!Number.isSafeInteger(size) || size < 5 * 1024 * 1024 || size > 100 * 1024 * 1024) throw new Error('The upload service returned an invalid chunk size. Please try again.');
  return size;
}

export function* cloudinaryChunkRanges(size: number, chunkSize: number) {
  if (!Number.isSafeInteger(size) || size <= 0) throw new Error('The selected file is empty or invalid.');
  cloudinaryChunkSize(chunkSize);
  for (let start = 0; start < size; start += chunkSize) {
    const end = Math.min(start + chunkSize, size);
    yield { start, end, header: `bytes ${start}-${end - 1}/${size}` };
  }
}

export function cloudinaryProgress(start: number, end: number, total: number, percentage: number): number {
  return Math.min(100, Math.max(0, Math.round((start + (end - start) * Math.min(100, Math.max(0, percentage)) / 100) / total * 100)));
}

export function assertCloudinaryAsset(result: Record<string, unknown>, publicId: unknown, resourceType: string, chunked: boolean) {
  if (chunked && result.done !== true) throw new Error('Cloudinary has not confirmed the complete video upload. Please try again.');
  if (result.done === false || typeof publicId !== 'string' || !publicId || result.public_id !== publicId || result.resource_type !== resourceType ||
      typeof result.signature !== 'string' || !result.signature || !Number.isSafeInteger(result.version) || Number(result.version) <= 0 ||
      !Number.isSafeInteger(result.bytes) || Number(result.bytes) <= 0) {
    throw new Error('The uploaded asset could not be confirmed by Cloudinary. Please try again.');
  }
}
