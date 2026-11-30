import assert from 'node:assert/strict';
import test from 'node:test';
import { assertBlobFile, blobUploadConstraints, checkBlobMagic, parseBlobPath, parseByteRange, validateBlobRequest } from '../src/lib/blob-validation';
import { getUploadStorage } from '../src/components/admin/api';
import type { AdminStatus } from '../src/lib/types';

const id = '0cce913e-3406-466e-9045-60d14edf6ce6';
const pathname = `utibe-portfolio/image/${id}.png`;

test('private uploads accept only scoped UUID destinations of the correct media type', () => {
  assert.equal(parseBlobPath(pathname).purpose, 'image');
  for (const value of [
    `https://other.example/${pathname}`, `../${pathname}`, pathname.replace('/image/', '/video/'),
    pathname.replace('.png', '.svg'), pathname.replace(id, '..'), `${pathname}?token=anything`,
    pathname.replace('/image/', '//image/'), pathname.replace('utibe-portfolio/', 'another-store/')
  ]) assert.throws(() => parseBlobPath(value), value);
});

test('upload intent rejects oversized files and misleading request fields', () => {
  const request = { purpose: 'image', filename: 'work.png', size: 100, mime: 'image/png' };
  assert.equal(validateBlobRequest(request).size, 100);
  for (const change of [{ size: 0 }, { size: 10 * 1024 * 1024 + 1 }, { mime: 'text/html' }, { filename: 'work.svg' }, { administrator: true }]) {
    assert.throws(() => validateBlobRequest({ ...request, ...change }));
  }
  assert.equal(blobUploadConstraints('video', 123).maximumSizeInBytes, 100 * 1024 * 1024);
  assert.equal(blobUploadConstraints('image', 123).allowOverwrite, false);
});

test('completed files must match the reserved size, type, destination and actual bytes', () => {
  const expected = { size: 100, mime: 'image/png' };
  assert.doesNotThrow(() => assertBlobFile('image', pathname, expected, { size: 100, contentType: 'image/png' }));
  assert.throws(() => assertBlobFile('image', pathname, expected, { size: 101, contentType: 'image/png' }));
  assert.throws(() => assertBlobFile('image', pathname, expected, { size: 100, contentType: 'image/jpeg' }));
  assert.throws(() => assertBlobFile('thumbnail', pathname, expected, { size: 100, contentType: 'image/png' }));
  const png = Buffer.from([137,80,78,71,13,10,26,10]);
  assert.doesNotThrow(() => checkBlobMagic('image', 'image/png', png));
  assert.throws(() => checkBlobMagic('image', 'image/jpeg', png));
  assert.throws(() => checkBlobMagic('image', 'image/png', Buffer.from('<html>fake image</html>')));
});

test('video ranges support seeks and suffixes while rejecting invalid or unbounded input', () => {
  assert.equal(parseByteRange(null, 100), null);
  assert.deepEqual(parseByteRange('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseByteRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseByteRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.deepEqual(parseByteRange('bytes=0-1000', 100), { start: 0, end: 99 });
  for (const range of ['bytes=-0', 'bytes=100-', 'bytes=20-10', 'bytes=-', 'bytes=0-1,5-6', 'bytes=0-9007199254740992', 'bytes=9007199254740992-', 'items=0-9']) assert.throws(() => parseByteRange(range, 100));
});

test('admin upload mode honours new storage settings and remains compatible with the old status API', () => {
  const status: AdminStatus = { authenticated: true, configured: true, mode: 'firebase', cloudinary: false };
  assert.equal(getUploadStorage({ ...status, storage: 'blob' }), 'blob');
  assert.equal(getUploadStorage({ ...status, cloudinary: true }), 'cloudinary');
  assert.equal(getUploadStorage({ ...status, mode: 'local' }), 'local');
  assert.equal(getUploadStorage(status), 'unconfigured');
});
