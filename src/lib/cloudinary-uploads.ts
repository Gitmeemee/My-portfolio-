import 'server-only';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { cloud, cloudinaryConfigured } from './cloudinary';
import { assertCloudinaryAsset, cloudinaryAccountLimits, cloudinaryUploadRequestSchema, parseCloudinaryPublicId } from './cloudinary-validation';
import { database, firebaseConfigured } from './firebase-admin';
import { HttpError } from './http';
import { changeLocal, localEnabled, readLocal } from './local-store';
import { getUpload, mediaKey, presentMedia, saveUpload } from './repository';
import { uploadLimitLabel, type UploadLimits } from './upload-policy';
import { formats, validateFile } from './uploads';
import type { Media } from './types';

const intentSchema = cloudinaryUploadRequestSchema.omit({ uploadId: true }).extend({
  publicId: z.string().min(1).max(300), createdAt: z.string().min(1).max(40), validUntil: z.number().int().positive(),
}).strict();
export type CloudinaryUploadIntent = z.infer<typeof intentSchema>;
const completionSchema = z.object({
  purpose: z.enum(['video', 'image', 'thumbnail', 'photo', 'cv']), uploadId: z.string().uuid().optional(),
  result: z.object({
    public_id: z.string().min(1).max(300), signature: z.string().min(1).max(128), version: z.number().int().positive(),
  }).passthrough(),
}).strict();

let cachedLimits: { key: string; until: number; limits: UploadLimits } | undefined;
let pendingLimits: { key: string; request: Promise<UploadLimits> } | undefined;
function requireCloudinary() {
  if (!cloudinaryConfigured()) throw new HttpError(503, 'Connect Cloudinary before uploading files online.');
}

export async function getCloudinaryUploadLimits(): Promise<UploadLimits> {
  const fallback = cloudinaryAccountLimits(undefined);
  if (!cloudinaryConfigured()) return fallback;
  const key = `${process.env.CLOUDINARY_CLOUD_NAME}:${process.env.CLOUDINARY_API_KEY}`;
  if (cachedLimits?.key === key && cachedLimits.until > Date.now()) return { ...cachedLimits.limits };
  if (pendingLimits?.key === key) return { ...await pendingLimits.request };
  const request = (async () => {
    let limits = fallback;
    try { limits = cloudinaryAccountLimits(await cloud().api.usage({ timeout: 10_000 })); }
    catch { /* A failed account lookup must never increase the known-safe fallback. */ }
    cachedLimits = { key, until: Date.now() + 5 * 60 * 1000, limits };
    return limits;
  })();
  pendingLimits = { key, request };
  try { return { ...await request }; }
  finally { if (pendingLimits?.request === request) pendingLimits = undefined; }
}

async function getIntent(id: string): Promise<CloudinaryUploadIntent> {
  // Validate before using an ID in a database path or local object lookup.
  parseCloudinaryPublicId(`utibe-portfolio/video/${id}`);
  let value: unknown;
  if (firebaseConfigured()) {
    const snapshot = await database().doc(`cloudinaryUploadIntents/${id}`).get();
    if (snapshot.exists) value = snapshot.data();
  } else if (localEnabled()) value = (await readLocal<Record<string, CloudinaryUploadIntent>>('cloudinary-upload-intents', () => ({})))[id];
  else throw new HttpError(503, 'Connect the portfolio database before uploading.');
  const parsed = intentSchema.safeParse(value);
  if (!parsed.success || parsed.data.validUntil <= Date.now()) throw new HttpError(400, 'This upload has expired or could not be verified. Select the file again.');
  const destination = parseCloudinaryPublicId(parsed.data.publicId);
  if (destination.id !== id || destination.purpose !== parsed.data.purpose) throw new HttpError(400, 'The upload destination could not be verified.');
  validateFile(parsed.data.purpose, parsed.data.filename, parsed.data.size, parsed.data.mime);
  return parsed.data;
}

async function saveIntent(id: string, intent: CloudinaryUploadIntent) {
  if (firebaseConfigured()) await database().doc(`cloudinaryUploadIntents/${id}`).set(intent);
  else if (localEnabled()) await changeLocal<Record<string, CloudinaryUploadIntent>>('cloudinary-upload-intents', () => ({}), all => ({
    ...Object.fromEntries(Object.entries(all).filter(([, entry]) => entry.validUntil > Date.now())), [id]: intent,
  }));
  else throw new HttpError(503, 'Connect the portfolio database before uploading.');
}

export async function signCloudinaryUpload(value: unknown) {
  requireCloudinary();
  const body = cloudinaryUploadRequestSchema.parse(value);
  const purpose = validateFile(body.purpose, body.filename, body.size, body.mime);
  const limits = await getCloudinaryUploadLimits();
  if (body.size > limits[purpose]) throw new HttpError(400, `Your Cloudinary account accepts files up to ${uploadLimitLabel(purpose, 'cloudinary', limits[purpose])}. Choose a smaller file.`);
  const uploadId = body.uploadId ?? randomUUID();
  let intent: CloudinaryUploadIntent;
  if (body.uploadId) {
    intent = await getIntent(uploadId);
    if (intent.purpose !== purpose || intent.filename !== body.filename || intent.size !== body.size || intent.mime !== body.mime) {
      throw new HttpError(400, 'The selected file does not match this upload. Select the file again.');
    }
  } else {
    const publicId = `utibe-portfolio/${purpose}/${uploadId}${purpose === 'cv' ? '.pdf' : ''}`;
    parseCloudinaryPublicId(publicId);
    intent = { purpose, filename: body.filename, size: body.size, mime: body.mime, publicId, createdAt: new Date().toISOString(), validUntil: Date.now() + 4 * 60 * 60 * 1000 };
    await saveIntent(uploadId, intent);
  }
  const resourceType = purpose === 'video' ? 'video' : purpose === 'cv' ? 'raw' : 'image';
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { timestamp, public_id: intent.publicId, type: 'authenticated', overwrite: false, allowed_formats: formats[purpose].join(',') };
  const signature = cloud().utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return {
    uploadId, expiresAt: (timestamp + 3600) * 1000, chunkSize: 20 * 1024 * 1024,
    maxBytes: limits[purpose], resourceType,
    url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
    params: { ...params, signature, api_key: process.env.CLOUDINARY_API_KEY! },
  };
}

export async function completeCloudinaryUpload(value: unknown): Promise<Media> {
  requireCloudinary();
  const body = completionSchema.parse(value);
  const destination = parseCloudinaryPublicId(body.result.public_id);
  if (destination.purpose !== body.purpose || (body.uploadId && destination.id !== body.uploadId)) throw new HttpError(400, 'The upload destination could not be verified.');
  const expected = Buffer.from(cloud().utils.api_sign_request({ public_id: body.result.public_id, version: body.result.version }, process.env.CLOUDINARY_API_SECRET!));
  const signature = Buffer.from(body.result.signature);
  if (expected.length !== signature.length || !timingSafeEqual(expected, signature)) throw new HttpError(400, 'The upload signature is invalid.');
  const candidate: Media = { kind: 'upload', url: '', publicId: body.result.public_id, storageProvider: 'cloudinary' };
  const existing = await getUpload(mediaKey(candidate));
  if (existing?.media.kind === 'upload' && existing.media.publicId === candidate.publicId && existing.media.storageProvider !== 'blob' && existing.purpose === body.purpose) {
    return presentMedia(existing.media)!;
  }
  const intent = await getIntent(destination.id);
  if (intent.publicId !== body.result.public_id || intent.purpose !== body.purpose) throw new HttpError(400, 'The upload details could not be verified.');
  const resourceType = body.purpose === 'video' ? 'video' : body.purpose === 'cv' ? 'raw' : 'image';
  const asset = await cloud().api.resource(intent.publicId, { resource_type: resourceType, type: 'authenticated' });
  const verified = assertCloudinaryAsset(intent, asset);
  const limits = await getCloudinaryUploadLimits();
  if (asset.bytes > limits[body.purpose]) throw new HttpError(400, 'This upload exceeds your Cloudinary account file-size limit.');
  const media: Media = { ...candidate, resourceType: verified.resourceType, format: verified.format, deliveryType: 'authenticated' };
  await saveUpload({ media, purpose: body.purpose, mime: verified.mime, bytes: asset.bytes, createdAt: new Date().toISOString() });
  return presentMedia(media)!;
}
