import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { requireAdmin } from '@/lib/auth';
import { localEnabled, dataDirectory } from '@/lib/local-store';
import { firebaseConfigured } from '@/lib/firebase-admin';
import { presentMedia, saveUpload } from '@/lib/repository';
import { checkMagic, validateFile } from '@/lib/uploads';
import { uploadLimit, uploadLimitLabel } from '@/lib/upload-policy';
import { failure, HttpError, json, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import type { Media } from '@/lib/types';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request);
    if (!localEnabled() || firebaseConfigured()) throw new HttpError(503, 'Use the connected private storage uploader for the online portfolio.');
    await rateLimit(request, 'upload', 60, 60 * 60 * 1000);
    const length = Number(request.headers.get('content-length') || 0);
    if (length > 101 * 1024 * 1024) throw new HttpError(413, 'The file is too large.');
    const form = await request.formData(); const file = form.get('file'); const purpose = form.get('purpose');
    if (!(file instanceof File) || typeof purpose !== 'string') throw new HttpError(400, 'Choose a file to upload.');
    const kind = validateFile(purpose, file.name, file.size, file.type);
    if (file.size > uploadLimit(kind, 'local')) throw new HttpError(413, `Local files can be up to ${uploadLimitLabel(kind, 'local')}. Upload larger videos through the online dashboard.`);
    const bytes = new Uint8Array(await file.arrayBuffer()); checkMagic(kind, bytes);
    const id = randomUUID(); const ext = file.name.toLowerCase().split('.').pop()!;
    const directory = path.join(dataDirectory(), 'media'); await mkdir(directory, { recursive: true });
    const filename = `${id}.${ext}`; await writeFile(path.join(directory, filename), bytes, { mode: 0o600 });
    const media: Media = { kind: 'upload', url: '', publicId: id, resourceType: kind === 'video' ? 'video' : kind === 'cv' ? 'raw' : 'image', format: ext, deliveryType: 'authenticated' };
    await saveUpload({ media, purpose: kind, mime: file.type, bytes: file.size, localPath: filename, createdAt: new Date().toISOString() });
    return json({ media: presentMedia(media) }, 201);
  } catch (error) { return failure(error); }
}
