import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/auth';
import { cloud, cloudinaryConfigured } from '@/lib/cloudinary';
import { formats, validateFile } from '@/lib/uploads';
import { uploadLimit, uploadLimitLabel } from '@/lib/upload-policy';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); await rateLimit(request, 'upload-sign', 60, 60 * 60 * 1000);
    if (!cloudinaryConfigured()) throw new HttpError(503, 'Connect Cloudinary before uploading files online.');
    const body = await readJson(request, 5000);
    const purpose = validateFile(body.purpose, body.filename, body.size, body.mime);
    const maxBytes = uploadLimit(purpose, 'cloudinary');
    if (body.size > maxBytes) throw new HttpError(400, `This uploader accepts files up to ${uploadLimitLabel(purpose, 'cloudinary')}. Use private Blob storage for larger videos.`);
    const resourceType = purpose === 'video' ? 'video' : purpose === 'cv' ? 'raw' : 'image';
    const suffix = purpose === 'cv' ? '.pdf' : '';
    const params = { timestamp: Math.floor(Date.now() / 1000), public_id: `utibe-portfolio/${purpose}/${randomUUID()}${suffix}`, type: 'authenticated', overwrite: false, allowed_formats: formats[purpose].join(',') };
    const signature = cloud().utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
    return json({ url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`, params: { ...params, signature, api_key: process.env.CLOUDINARY_API_KEY }, resourceType, maxBytes });
  } catch (error) { return failure(error); }
}
