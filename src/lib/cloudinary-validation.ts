import { z } from 'zod';
import { uploadLimits, type UploadPurpose } from './upload-policy';

const purposes = ['video', 'image', 'thumbnail', 'photo', 'cv'] as const;
const uuidV4 = '[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}';
const destination = new RegExp(`^utibe-portfolio/(video|image|thumbnail|photo|cv)/(${uuidV4})(\\.pdf)?$`);

export const cloudinaryUploadRequestSchema = z.object({
  purpose: z.enum(purposes),
  filename: z.string().min(1).max(240),
  size: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  mime: z.string().min(1).max(100),
  uploadId: z.string().uuid().optional(),
}).strict();
export type CloudinaryUploadRequest = z.infer<typeof cloudinaryUploadRequestSchema>;

function invalid(message: string): never {
  throw new z.ZodError([{ code: 'custom', path: [], message }]);
}

export function parseCloudinaryPublicId(publicId: unknown): { purpose: UploadPurpose; id: string } {
  if (typeof publicId !== 'string') return invalid('The upload destination is invalid.');
  const match = destination.exec(publicId);
  // A JavaScript $ anchor also matches before a final newline: require the full input.
  if (!match || match[0] !== publicId || (match[3] && match[1] !== 'cv')) return invalid('The upload destination is invalid.');
  return { purpose: match[1] as UploadPurpose, id: match[2] };
}

function ownValue(value: unknown, key: string): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const property = Object.getOwnPropertyDescriptor(value, key);
  return property && 'value' in property ? property.value : undefined;
}

export function cloudinaryAccountLimits(value: unknown): Record<UploadPurpose, number> {
  const limits = ownValue(value, 'media_limits');
  const validLimit = (key: string, fallback: number, ceiling: number) => {
    const candidate = ownValue(limits, key);
    return typeof candidate === 'number' && Number.isSafeInteger(candidate) && candidate > 0 ? Math.min(candidate, ceiling) : fallback;
  };
  const image = validLimit('image_max_size_bytes', uploadLimits.image, uploadLimits.image);
  return {
    video: validLimit('video_max_size_bytes', 100 * 1024 * 1024, uploadLimits.video),
    image, thumbnail: image, photo: image,
    cv: validLimit('raw_max_size_bytes', uploadLimits.cv, uploadLimits.cv),
  };
}

export type CloudinaryAssetIntent = { purpose: UploadPurpose; publicId: string; size: number; mime: string };
export type VerifiedCloudinaryAsset = { format: string; resourceType: 'video' | 'image' | 'raw'; mime: string };

export function assertCloudinaryAsset(intent: CloudinaryAssetIntent, asset: unknown): VerifiedCloudinaryAsset {
  const parsed = parseCloudinaryPublicId(intent.publicId);
  if (parsed.purpose !== intent.purpose || !Number.isSafeInteger(intent.size) || intent.size <= 0 || intent.size > uploadLimits[parsed.purpose]) {
    return invalid('The upload details could not be verified.');
  }
  const resourceType = intent.purpose === 'video' ? 'video' : intent.purpose === 'cv' ? 'raw' : 'image';
  const bytes = ownValue(asset, 'bytes');
  if (ownValue(asset, 'public_id') !== intent.publicId || ownValue(asset, 'type') !== 'authenticated' || ownValue(asset, 'resource_type') !== resourceType || bytes !== intent.size || typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes <= 0) {
    return invalid('The uploaded file does not match the selected file. Please upload it again.');
  }
  const declaredFormat = ownValue(asset, 'format');
  const format = typeof declaredFormat === 'string' ? declaredFormat.toLowerCase()
    : intent.purpose === 'cv' && intent.publicId.endsWith('.pdf') && declaredFormat == null ? 'pdf' : '';
  const allowedFormats = intent.purpose === 'video' ? ['mp4'] : intent.purpose === 'cv' ? ['pdf'] : ['jpg', 'jpeg', 'png', 'webp'];
  if (!allowedFormats.includes(format)) return invalid('This upload does not meet the file requirements.');
  const mime = resourceType === 'video' ? 'video/mp4' : resourceType === 'raw' ? 'application/pdf' : `image/${format === 'jpg' ? 'jpeg' : format}`;
  if (mime !== intent.mime) return invalid('The uploaded file type does not match the selected file.');
  return { format, resourceType, mime };
}
