import { requireAdmin } from '@/lib/auth';
import { signCloudinaryUpload } from '@/lib/cloudinary-uploads';
import { failure, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); await rateLimit(request, 'upload-sign', 60, 60 * 60 * 1000);
    return json(await signCloudinaryUpload(await readJson(request, 5000)));
  } catch (error) { return failure(error); }
}
