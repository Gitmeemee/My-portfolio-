import { NextResponse } from 'next/server';
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const localRequest = !process.env.VERCEL && !process.env.CF_PAGES && isLoopback(request);
  const expected = !localRequest && process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : new URL(request.url).origin;
  if (!origin || origin !== expected) throw new HttpError(403, 'This request could not be verified. Refresh the page and try again.');
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new HttpError(403, 'Cross-site requests are not allowed.');
}
export function isLoopback(request: Request) {
  const host = new URL(request.url).hostname;
  return ['localhost', '127.0.0.1', '[::1]'].includes(host);
}
export async function readJson(request: Request, max = 128_000) {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Send a JSON request.');
  if (Number(request.headers.get('content-length') || 0) > max) throw new HttpError(413, 'This request is too large.');
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); throw new HttpError(413, 'This request is too large.'); }
      chunks.push(value);
    }
  }
  const body = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(body); } catch { throw new HttpError(400, 'The request could not be read.'); }
}
export function failure(error: unknown) {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  if (error && typeof error === 'object' && 'issues' in error) {
    const issues = (error as { issues: { message: string; path: (string | number)[] }[] }).issues;
    return json({ error: issues.slice(0, 3).map(i => `${i.path.join('.')}: ${i.message}`).join('; ') }, 400);
  }
  console.error('Portfolio request failed:', error instanceof Error ? error.message : 'Unknown error');
  return json({ error: 'Something went wrong. Please try again.' }, 500);
}
export function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } }); }
