import { requireAdmin } from '@/lib/auth';
import { blobUploadProtocol, createBlobIntent } from '@/lib/vercel-blob';
import { failure, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); await rateLimit(request, 'blob-upload-sign', 60, 60 * 60 * 1000);
    const intent = await createBlobIntent(await readJson(request, 5000));
    return json({ pathname: intent.pathname, protocol: blobUploadProtocol() }, 201);
  } catch (error) { return failure(error); }
}
