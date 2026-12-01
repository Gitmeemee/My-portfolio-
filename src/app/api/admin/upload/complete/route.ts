import { requireAdmin } from '@/lib/auth';
import { completeCloudinaryUpload } from '@/lib/cloudinary-uploads';
import { failure, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); await rateLimit(request, 'upload-complete', 120, 60 * 60 * 1000);
    return json({ media: await completeCloudinaryUpload(await readJson(request, 32000)) }, 201);
  } catch (error) { return failure(error); }
}
