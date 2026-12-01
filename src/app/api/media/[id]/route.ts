import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import path from 'node:path';
import { authenticated } from '@/lib/auth';
import { cloud, cloudinaryConfigured } from '@/lib/cloudinary';
import { dataDirectory, localEnabled } from '@/lib/local-store';
import { getUpload, publiclyReferenced } from '@/lib/repository';
import { getPrivateBlob } from '@/lib/vercel-blob';
import { parseByteRange } from '@/lib/blob-validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const record = await getUpload(id);
  if (!record || (!await authenticated(request) && !await publiclyReferenced(id))) return new Response('Not found', { status: 404 });
  const headers: Record<string, string> = { 'Content-Type': record.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Accept-Ranges': 'bytes', 'Content-Disposition': record.purpose === 'cv' ? 'attachment; filename="Utibe-Paul-CV.pdf"' : 'inline' };
  const range = request.headers.get('range');
  if (record.media.storageProvider === 'blob') {
    let selectedRange;
    try { selectedRange = parseByteRange(range, record.bytes); }
    catch { return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${record.bytes}`, 'Cache-Control': 'private, no-store' } }); }
    let result;
    try { result = await getPrivateBlob(record.media.publicId!, selectedRange, request.signal); }
    catch { return new Response('Media temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'private, no-store' } }); }
    if (!result) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
    if (result.statusCode !== 200 || !result.stream) return new Response('Media temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'private, no-store' } });
    const contentRange = result.headers.get('content-range');
    const expectedRange = selectedRange ? `bytes ${selectedRange.start}-${selectedRange.end}/${record.bytes}` : null;
    // The SDK normalises successful private reads to 200; raw headers identify 206.
    if (contentRange !== expectedRange) {
      await result.stream.cancel().catch(() => undefined);
      return new Response('Media temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (contentRange) headers['Content-Range'] = contentRange;
    const length = result.headers.get('content-length');
    if (length) headers['Content-Length'] = length;
    const etag = result.headers.get('etag'); if (etag) headers.ETag = etag;
    return new Response(result.stream, { status: contentRange ? 206 : 200, headers });
  }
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
  if (!cloudinaryConfigured()) return new Response('Media storage is not connected', { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  let selectedRange;
  try { selectedRange = parseByteRange(range, record.bytes); }
  catch { return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${record.bytes}`, 'Cache-Control': 'private, no-store' } }); }
  const url = cloud().url(record.media.publicId!, { resource_type: record.media.resourceType, type: 'authenticated', sign_url: true, secure: true, ...(record.media.resourceType === 'raw' ? {} : { format: record.media.format }) });
  let response: Response;
  try { response = await fetch(url, { headers: selectedRange ? { Range: `bytes=${selectedRange.start}-${selectedRange.end}` } : {}, cache: 'no-store', signal: request.signal }); }
  catch { return new Response('Media temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'private, no-store' } }); }
  if (response.status === 416) { await response.body?.cancel(); return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${record.bytes}`, 'Cache-Control': 'private, no-store' } }); }
  if (!response.ok) { await response.body?.cancel(); return new Response('Media temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'private, no-store' } }); }
  for (const key of ['Content-Length', 'Content-Range']) { const value = response.headers.get(key); if (value) headers[key] = value; }
  return new Response(response.body, { status: response.status, headers });
}
