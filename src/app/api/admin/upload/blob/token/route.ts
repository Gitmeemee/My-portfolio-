import { issueSignedToken } from '@vercel/blob';
import { handleUpload, handleUploadPresigned, type HandleUploadBody, type HandleUploadPresignedBody } from '@vercel/blob/client';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { blobUploadProtocol, completeBlobUpload, getBlobIntent } from '@/lib/vercel-blob';
import { blobUploadConstraints } from '@/lib/blob-validation';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export const runtime = 'nodejs';
const payloadSchema = z.object({ purpose: z.enum(['video','image','thumbnail','photo','cv']), size: z.number().int().positive(), mime: z.string().min(1).max(100) }).strict();

export async function POST(request: Request) {
  try {
    const body = await readJson(request, 32000);
    const authorize = async (pathname: string, clientPayload: string | null) => {
      sameOrigin(request); await requireAdmin(request); await rateLimit(request, 'blob-upload-token', 120, 60 * 60 * 1000);
      let value: unknown;
      try { value = JSON.parse(clientPayload || 'null'); } catch { throw new HttpError(400, 'The upload details could not be read.'); }
      const payload = payloadSchema.parse(value);
      const intent = await getBlobIntent(pathname);
      if (payload.purpose !== intent.purpose || payload.size !== intent.size || payload.mime !== intent.mime) throw new HttpError(400, 'The upload details could not be verified.');
      return { ...blobUploadConstraints(intent.purpose, intent.validUntil), allowedContentTypes: [intent.mime], maximumSizeInBytes: intent.size };
    };
    const onUploadCompleted = async ({ blob }: { blob: { pathname: string } }) => { await completeBlobUpload(blob.pathname); };
    // Provider callbacks do not carry browser cookies. The SDK verifies their signature
    // using the appropriate store credential; guard the issuance callback only.
    if (blobUploadProtocol() === 'legacy') {
      return json(await handleUpload({ body: body as HandleUploadBody, request, onBeforeGenerateToken: authorize, onUploadCompleted }));
    }
    if (blobUploadProtocol() !== 'presigned') throw new HttpError(503, 'Private media storage has not been connected yet.');
    const result = await handleUploadPresigned({
      body: body as HandleUploadPresignedBody, request,
      getSignedToken: async (pathname, clientPayload) => {
        const constraints = await authorize(pathname, clientPayload);
        const token = await issueSignedToken({ pathname, operations: ['put'], validUntil: constraints.validUntil, allowedContentTypes: constraints.allowedContentTypes, maximumSizeInBytes: constraints.maximumSizeInBytes });
        return { token, urlOptions: constraints };
      },
      onUploadCompleted
    });
    return json(result);
  } catch (error) { return failure(error); }
}
