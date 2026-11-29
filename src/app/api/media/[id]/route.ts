import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import path from 'node:path';
import { authenticated } from '@/lib/auth';
import { cloud } from '@/lib/cloudinary';
import { dataDirectory, localEnabled } from '@/lib/local-store';
import { getUpload, publiclyReferenced } from '@/lib/repository';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const record = await getUpload(id);
  if (!record || (!await authenticated(request) && !await publiclyReferenced(id))) return new Response('Not found', { status: 404 });
  const headers: Record<string, string> = { 'Content-Type': record.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Accept-Ranges': 'bytes', 'Content-Disposition': record.purpose === 'cv' ? 'attachment; filename="Utibe-Paul-CV.pdf"' : 'inline' };
  const range = request.headers.get('range');
  if (record.localPath && localEnabled()) {
    if (path.basename(record.localPath) !== record.localPath) return new Response('Not found', { status: 404 });
    const filename = path.join(dataDirectory(), 'media', record.localPath);
    let size: number; try { size = (await stat(filename)).size; } catch { return new Response('Not found', { status: 404 }); }
    let start = 0, end = size - 1, status = 200;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      if (!match[1]) start = Math.max(0, size - Number(match[2]));
      else { start = Number(match[1]); if (match[2]) end = Math.min(Number(match[2]), size - 1); }
      if (start > end || start >= size || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }
    headers['Content-Length'] = String(end - start + 1);
    return new Response(Readable.toWeb(createReadStream(filename, { start, end })) as ReadableStream, { status, headers });
  }
  // Stream authenticated Cloudinary media without exposing a permanent signed CDN URL.
  const url = cloud().url(record.media.publicId!, { resource_type: record.media.resourceType, type: 'authenticated', sign_url: true, secure: true, ...(record.media.resourceType === 'raw' ? {} : { format: record.media.format }) });
  const response = await fetch(url, { headers: range ? { Range: range } : {}, cache: 'no-store', signal: request.signal });
  if (!response.ok && response.status !== 206) return new Response('Media temporarily unavailable', { status: 502 });
  for (const key of ['Content-Length', 'Content-Range']) { const value = response.headers.get(key); if (value) headers[key] = value; }
  return new Response(response.body, { status: response.status, headers });
}
