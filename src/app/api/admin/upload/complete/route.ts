import { requireAdmin } from '@/lib/auth';
import { cloud } from '@/lib/cloudinary';
import { formats, uploadLimits, type Purpose } from '@/lib/uploads';
import { uploadLimit } from '@/lib/upload-policy';
import { presentMedia, saveUpload } from '@/lib/repository';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { timingSafeEqual } from 'node:crypto';
import type { Media } from '@/lib/types';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); const { purpose, result } = await readJson(request, 32000);
    if (typeof purpose !== 'string' || !Object.hasOwn(uploadLimits, purpose) || !result || typeof result.public_id !== 'string' || typeof result.signature !== 'string' || !Number.isInteger(result.version)) throw new HttpError(400, 'The upload could not be verified.');
    const kind = purpose as Purpose; const resourceType = kind === 'video' ? 'video' : kind === 'cv' ? 'raw' : 'image';
    if (!result.public_id.startsWith(`utibe-portfolio/${kind}/`)) throw new HttpError(400, 'Invalid upload destination.');
    const expected = Buffer.from(cloud().utils.api_sign_request({ public_id: result.public_id, version: result.version }, process.env.CLOUDINARY_API_SECRET!));
    const signature = Buffer.from(result.signature);
    if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) throw new HttpError(400, 'The upload signature is invalid.');
    const asset = await cloud().api.resource(result.public_id, { resource_type: resourceType, type: 'authenticated' });
    const format = (asset.format || (kind === 'cv' && result.public_id.endsWith('.pdf') ? 'pdf' : '')).toLowerCase();
    if (!formats[kind].includes(format) || asset.bytes <= 0 || asset.bytes > uploadLimit(kind, 'cloudinary') || asset.type !== 'authenticated') throw new HttpError(400, 'This upload does not meet the file requirements.');
    const mime = kind === 'video' ? 'video/mp4' : kind === 'cv' ? 'application/pdf' : `image/${format === 'jpg' ? 'jpeg' : format}`;
    const media: Media = { kind: 'upload', url: '', publicId: asset.public_id, resourceType, format, deliveryType: 'authenticated' };
    await saveUpload({ media, purpose: kind, mime, bytes: asset.bytes, createdAt: new Date().toISOString() });
    return json({ media: presentMedia(media) }, 201);
  } catch (error) { return failure(error); }
}
