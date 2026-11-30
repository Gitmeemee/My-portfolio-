import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { completeBlobUpload } from '@/lib/vercel-blob';
import { failure, json, readJson, sameOrigin } from '@/lib/http';
export const runtime = 'nodejs';
const schema = z.object({ pathname: z.string().min(1).max(300), purpose: z.enum(['video','image','thumbnail','photo','cv']) }).strict();
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request);
    const body = schema.parse(await readJson(request, 5000));
    return json({ media: await completeBlobUpload(body.pathname, body.purpose, request.signal) }, 201);
  } catch (error) { return failure(error); }
}
