import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { uploadFile, validateFile } from '../src/components/admin/api';
import { assertCloudinaryAsset, assertCloudinaryRefresh, cloudinaryChunkRanges, cloudinaryChunkSize, cloudinarySignatureNeedsRefresh, DEFAULT_CLOUDINARY_CHUNK_SIZE } from '../src/lib/cloudinary-upload';

const MB = 1024 * 1024;
const publicId = 'utibe-portfolio/video/test-video';
type SentChunk = { headers: Record<string, string>; data: FormData; size: number };

function mockProvider(t: TestContext, options: { size: number; chunkSize?: number; maxBytes?: number; finalDone?: boolean | 'omit'; abort?: () => void; uploadId?: string; expiresAt?: number; afterChunk?: (index: number) => void }) {
  const originalFetch = globalThis.fetch;
  const originalXHR = globalThis.XMLHttpRequest;
  const chunks: SentChunk[] = [];
  const signBodies: Record<string, unknown>[] = [];
  const completionBodies: Record<string, unknown>[] = [];
  let completed = 0;
  let active = 0;
  let maximumActive = 0;
  const params = { public_id: publicId, timestamp: 123456, signature: 'signed-upload', api_key: 'public-key', overwrite: false };
  class MockXHR {
    upload: { onprogress?: (event: ProgressEvent) => void } = {};
    onerror?: () => void; ontimeout?: () => void; onabort?: () => void; onload?: () => void;
    timeout = 0; withCredentials = false; status = 0; responseText = '';
    headers: Record<string, string> = {}; aborted = false;
    open(method: string, url: string) { assert.equal(method, 'POST'); assert.equal(url, 'https://api.cloudinary.com/v1_1/test/video/upload'); }
    setRequestHeader(key: string, value: string) { this.headers[key] = value; }
    abort() { this.aborted = true; this.onabort?.(); }
    send(data: FormData) {
      const part = data.get('file') as Blob;
      chunks.push({ data, headers: this.headers, size: part.size });
      active++; maximumActive = Math.max(maximumActive, active);
      if (options.abort) { options.abort(); return; }
      queueMicrotask(() => {
        if (this.aborted) return;
        this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 } as ProgressEvent);
        const range = this.headers['Content-Range'];
        const end = range ? Number(range.split('-')[1].split('/')[0]) + 1 : part.size;
        const final = end === options.size;
        const completionFlag = options.finalDone === 'omit' ? {} : options.finalDone !== undefined ? { done: options.finalDone } : range ? { done: true } : {};
        this.status = 200;
        this.responseText = JSON.stringify(final ? {
          ...completionFlag, public_id: publicId, signature: 'asset-signature', version: 123,
          resource_type: 'video', bytes: options.size,
        } : { done: false });
        active--; options.afterChunk?.(chunks.length); this.onload?.();
      });
    }
  }
  globalThis.XMLHttpRequest = MockXHR as unknown as typeof XMLHttpRequest;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === '/api/admin/upload/sign') {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>; signBodies.push(body);
      const refreshing = signBodies.length > 1;
      return Response.json({ url: 'https://api.cloudinary.com/v1_1/test/video/upload', params: refreshing ? { ...params, signature: 'refreshed-signature', timestamp: 123457 } : params, resourceType: 'video', maxBytes: options.maxBytes ?? 500 * MB, ...(options.chunkSize ? { chunkSize: options.chunkSize } : {}), ...(options.uploadId ? { uploadId: options.uploadId, expiresAt: refreshing ? Date.now() + 60 * 60 * 1000 : options.expiresAt } : {}) });
    }
    if (url === '/api/admin/upload/complete') { completed++; completionBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>); return Response.json({ media: { kind: 'upload', url: '/api/media/verified-video', publicId } }); }
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
  t.after(() => { globalThis.fetch = originalFetch; globalThis.XMLHttpRequest = originalXHR; });
  return { chunks, completed: () => completed, maximumActive: () => maximumActive, params, signBodies, completionBodies };
}

test('500 MB video ranges cover the full file with no gaps and 20 MB chunks', () => {
  const ranges = [...cloudinaryChunkRanges(500 * MB, DEFAULT_CLOUDINARY_CHUNK_SIZE)];
  assert.equal(ranges.length, 25);
  assert.equal(ranges[0].start, 0);
  assert.equal(ranges.at(-1)!.end, 500 * MB);
  for (let i = 1; i < ranges.length; i++) assert.equal(ranges[i].start, ranges[i - 1].end);
  assert.throws(() => cloudinaryChunkSize(1024));
  assert.throws(() => cloudinaryChunkSize(Number.NaN));
});

test('browser sends sequential chunks with one upload ID and unchanged signed parameters', async t => {
  const size = 12 * MB + 1;
  const provider = mockProvider(t, { size, chunkSize: 6 * MB });
  const progress: number[] = [];
  const file = new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' });
  const media = await uploadFile(file, 'video', 'cloudinary', value => progress.push(value));
  assert.equal(media.url, '/api/media/verified-video');
  assert.equal(provider.chunks.length, 3);
  assert.equal(provider.maximumActive(), 1);
  assert.deepEqual(provider.chunks.map(chunk => chunk.size), [6 * MB, 6 * MB, 1]);
  assert.deepEqual(provider.chunks.map(chunk => chunk.headers['Content-Range']), [`bytes 0-${6 * MB - 1}/${size}`, `bytes ${6 * MB}-${12 * MB - 1}/${size}`, `bytes ${12 * MB}-${12 * MB}/${size}`]);
  assert.equal(new Set(provider.chunks.map(chunk => chunk.headers['X-Unique-Upload-Id'])).size, 1);
  for (const chunk of provider.chunks) for (const [key, value] of Object.entries(provider.params)) assert.equal(chunk.data.get(key), String(value));
  assert.equal(provider.completed(), 1);
  assert.equal(progress.at(-1), 100);
  assert.ok(progress.every((value, index) => index === 0 || value >= progress[index - 1]));
});

for (const [label, size] of [['below', 15_051_722], ['exactly at', DEFAULT_CLOUDINARY_CHUNK_SIZE]] as const) {
  test(`video ${label} the chunk size completes with a regular response that omits done`, async t => {
    const uploadId = 'a408e843-2972-4ac6-8330-b1c45adc9cd5';
    const provider = mockProvider(t, { size, uploadId });
    const file = new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' });
    const media = await uploadFile(file, 'video', 'cloudinary', () => undefined);
    assert.equal(media.url, '/api/media/verified-video');
    assert.equal(provider.chunks.length, 1);
    assert.equal(provider.chunks[0].size, size);
    assert.deepEqual(provider.chunks[0].headers, {});
    for (const [key, value] of Object.entries(provider.params)) assert.equal(provider.chunks[0].data.get(key), String(value));
    assert.equal(provider.completed(), 1);
    assert.equal(provider.completionBodies[0].uploadId, uploadId);
    const result = provider.completionBodies[0].result as Record<string, unknown>;
    assert.equal(Object.hasOwn(result, 'done'), false);
    assert.equal(result.public_id, publicId);
    assert.equal(result.signature, 'asset-signature');
    assert.equal(result.bytes, size);
  });
}

test('Cloudinary account cap rejects before sending chunks', async t => {
  const size = 2 * MB;
  const provider = mockProvider(t, { size, maxBytes: MB });
  await assert.rejects(uploadFile(new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' }), 'video', 'cloudinary', () => undefined), /Cloudinary account.*1 MB/);
  assert.equal(provider.chunks.length, 0);
  assert.equal(provider.completed(), 0);
});

test('cancelling an active chunk prevents later chunks and completion', async t => {
  const size = 7 * MB;
  const controller = new AbortController();
  const provider = mockProvider(t, { size, chunkSize: 6 * MB, abort: () => controller.abort() });
  await assert.rejects(uploadFile(new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' }), 'video', 'cloudinary', () => undefined, controller.signal), error => error instanceof Error && error.name === 'AbortError');
  assert.equal(provider.chunks.length, 1);
  assert.equal(provider.completed(), 0);
});

for (const finalDone of [false, 'omit'] as const) {
  test(`chunked final response with done ${finalDone} is never registered as a finished asset`, async t => {
    const size = 7 * MB;
    const provider = mockProvider(t, { size, chunkSize: 6 * MB, finalDone });
    await assert.rejects(uploadFile(new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' }), 'video', 'cloudinary', () => undefined), /complete video upload/);
    assert.equal(provider.chunks.length, 2);
    assert.equal(provider.completed(), 0);
    assert.throws(() => assertCloudinaryAsset({ done: true, public_id: publicId }, publicId, 'video', true), /asset could not be confirmed/);
  });
}

test('signature refresh keeps the same upload, asset and Content-Range sequence', async t => {
  const originalNow = Date.now;
  let now = 1_800_000_000_000;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  const size = 7 * MB;
  const uploadId = 'a408e843-2972-4ac6-8330-b1c45adc9cd5';
  const provider = mockProvider(t, { size, chunkSize: 6 * MB, uploadId, expiresAt: now + 60 * 60 * 1000, afterChunk: index => { if (index === 1) now += 46 * 60 * 1000; } });
  await uploadFile(new File([new Uint8Array(size)], 'film.mp4', { type: 'video/mp4' }), 'video', 'cloudinary', () => undefined);
  assert.equal(provider.signBodies.length, 2);
  assert.equal(provider.signBodies[1].uploadId, uploadId);
  assert.deepEqual(provider.chunks.map(chunk => chunk.headers['X-Unique-Upload-Id']), [uploadId, uploadId]);
  assert.deepEqual(provider.chunks.map(chunk => chunk.data.get('public_id')), [publicId, publicId]);
  assert.deepEqual(provider.chunks.map(chunk => chunk.data.get('signature')), ['signed-upload', 'refreshed-signature']);
  assert.equal(provider.chunks[1].headers['Content-Range'], `bytes ${6 * MB}-${size - 1}/${size}`);
  assert.equal(provider.completed(), 1);
  assert.equal(provider.completionBodies[0].uploadId, uploadId);
});

test('refresh timing supports expiry warnings and legacy signers', () => {
  const signature = { url: 'https://api.cloudinary.com/v1_1/test/video/upload', params: { public_id: publicId }, maxBytes: 500 * MB, resourceType: 'video', uploadId: 'test-upload', expiresAt: 60 * 60 * 1000 };
  assert.equal(cloudinarySignatureNeedsRefresh(signature, 0, 44 * 60 * 1000), false);
  assert.equal(cloudinarySignatureNeedsRefresh(signature, 0, 45 * 60 * 1000), true);
  assert.equal(cloudinarySignatureNeedsRefresh({ ...signature, expiresAt: 10 * 60 * 1000 }, 0, 5 * 60 * 1000), true);
  assert.equal(cloudinarySignatureNeedsRefresh({ ...signature, uploadId: undefined }, 0, 2 * 60 * 60 * 1000), false);
  for (const patch of [{ url: 'https://example.invalid/upload' }, { maxBytes: 100 * MB }, { params: { public_id: 'different-asset' } }, { uploadId: 'different-upload' }, { resourceType: 'image' }]) assert.throws(() => assertCloudinaryRefresh(signature, { ...signature, ...patch }), /no longer matches/);
});

test('an explicit Cloudinary account limit controls file validation', () => {
  const file = { size: 200 * MB, name: 'large.mp4', type: 'video/mp4' } as File;
  assert.doesNotThrow(() => validateFile(file, 'video', 'cloudinary', 500 * MB));
  assert.throws(() => validateFile(file, 'video', 'cloudinary', 100 * MB), /100 MB/);
});
