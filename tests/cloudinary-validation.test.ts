import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCloudinaryAsset, cloudinaryAccountLimits, cloudinaryUploadRequestSchema, parseCloudinaryPublicId } from '../src/lib/cloudinary-validation';

const MB = 1024 * 1024;
const id = '0cce913e-3406-466e-9045-60d14edf6ce6';
const publicId = `utibe-portfolio/video/${id}`;
const intent = { purpose: 'video' as const, publicId, size: 500 * MB, mime: 'video/mp4' };
const asset = { public_id: publicId, resource_type: 'video', type: 'authenticated', bytes: intent.size, format: 'mp4' };

test('Cloudinary upload requests are strict and require bounded strings and safe positive integer sizes', () => {
  const request = { purpose: 'video', filename: 'reel.mp4', size: 500 * MB, mime: 'video/mp4' };
  assert.equal(cloudinaryUploadRequestSchema.parse({ ...request, uploadId: id }).uploadId, id);
  assert.equal(cloudinaryUploadRequestSchema.parse(request).size, 500 * MB);
  for (const change of [
    { purpose: '__proto__' }, { purpose: 'unknown' }, { filename: '' }, { filename: 'a'.repeat(241) },
    { mime: '' }, { mime: 'a'.repeat(101) }, { size: 0 }, { size: -1 }, { size: 1.5 },
    { size: NaN }, { size: Infinity }, { size: Number.MAX_SAFE_INTEGER + 1 }, { uploadId: 'not-a-uuid' }, { administrator: true },
  ]) assert.throws(() => cloudinaryUploadRequestSchema.parse({ ...request, ...change }));
});

test('Cloudinary destinations accept only exact portfolio UUIDv4 paths and optional CV PDF suffixes', () => {
  for (const purpose of ['video', 'image', 'thumbnail', 'photo', 'cv'] as const) {
    assert.deepEqual(parseCloudinaryPublicId(`utibe-portfolio/${purpose}/${id}`), { purpose, id });
  }
  assert.deepEqual(parseCloudinaryPublicId(`utibe-portfolio/cv/${id}.pdf`), { purpose: 'cv', id });
  for (const value of [
    null, {}, `https://example.test/${publicId}`, `../${publicId}`, `${publicId}/../other`,
    `${publicId}?token=value`, `${publicId}#fragment`, `${publicId}\n`, `${publicId}.mp4`, `${publicId}.pdf`,
    `utibe-portfolio/image/${id}.png`, `utibe-portfolio/cv/${id}.png`, `utibe-portfolio/cv/${id}.PDF`,
    publicId.replace('/video/', '//video/'), publicId.replace('utibe-portfolio/', 'other/'),
    publicId.replace('/video/', '/__proto__/'), publicId.replace(id, id.replace('-466e-', '-766e-')),
    publicId.replace(id, id.replace('-9045-', '-7045-')), publicId.replace(id, '%2e%2e'),
  ]) assert.throws(() => parseCloudinaryPublicId(value), String(value));
});

test('Cloudinary account limits use safe defaults and cap valid provider limits at application ceilings', () => {
  const defaults = { video: 100 * MB, image: 10 * MB, thumbnail: 10 * MB, photo: 10 * MB, cv: 10 * MB };
  for (const value of [undefined, null, [], {}, { media_limits: [] }, { media_limits: null }]) {
    assert.deepEqual(cloudinaryAccountLimits(value), defaults);
  }
  for (const value of [0, -1, 1.5, NaN, Infinity, '524288000', Number.MAX_SAFE_INTEGER + 1]) {
    assert.deepEqual(cloudinaryAccountLimits({ media_limits: { video_max_size_bytes: value, image_max_size_bytes: value, raw_max_size_bytes: value } }), defaults);
  }
  assert.deepEqual(cloudinaryAccountLimits({ media_limits: { video_max_size_bytes: 2_000 * MB, image_max_size_bytes: 20 * MB, raw_max_size_bytes: 20 * MB } }), { ...defaults, video: 500 * MB });
  assert.deepEqual(cloudinaryAccountLimits({ media_limits: { video_max_size_bytes: 90 * MB, image_max_size_bytes: 2 * MB, raw_max_size_bytes: 3 * MB } }), { video: 90 * MB, image: 2 * MB, thumbnail: 2 * MB, photo: 2 * MB, cv: 3 * MB });
  assert.equal(cloudinaryAccountLimits({ media_limits: { video_max_size_bytes: 500 * MB } }).video, 500 * MB);
  assert.equal(cloudinaryAccountLimits({ media_limits: { video_max_size_bytes: 500 * MB + 1 } }).video, 500 * MB);
});

test('Cloudinary account limits ignore inherited fields and do not invoke accessors', () => {
  const defaults = cloudinaryAccountLimits({});
  assert.deepEqual(cloudinaryAccountLimits(Object.create({ media_limits: { video_max_size_bytes: 500 * MB } })), defaults);
  assert.deepEqual(cloudinaryAccountLimits({ media_limits: Object.create({ video_max_size_bytes: 500 * MB }) }), defaults);
  assert.deepEqual(cloudinaryAccountLimits(Object.defineProperty({}, 'media_limits', { get() { throw new Error('Unexpected getter'); } })), defaults);
  assert.deepEqual(cloudinaryAccountLimits({ media_limits: Object.defineProperty({}, 'video_max_size_bytes', { get() { throw new Error('Unexpected getter'); } }) }), defaults);
});

test('Cloudinary completed video assets must match the exact reserved metadata at the inclusive 500 MB boundary', () => {
  assert.deepEqual(assertCloudinaryAsset(intent, asset), { format: 'mp4', resourceType: 'video', mime: 'video/mp4' });
  assert.deepEqual(assertCloudinaryAsset({ ...intent, size: 100 * MB + 1 }, { ...asset, bytes: 100 * MB + 1 }), { format: 'mp4', resourceType: 'video', mime: 'video/mp4' });
  assert.throws(() => assertCloudinaryAsset({ ...intent, size: 500 * MB + 1 }, { ...asset, bytes: 500 * MB + 1 }));
  for (const change of [
    { public_id: `${publicId}other` }, { type: 'upload' }, { type: 'private' }, { resource_type: 'image' },
    { bytes: intent.size - 1 }, { bytes: 0 }, { bytes: '524288000' }, { bytes: Infinity }, { bytes: 1.5 },
    { format: 'webm' }, { format: undefined }, { format: {} },
  ]) assert.throws(() => assertCloudinaryAsset(intent, { ...asset, ...change }));
  assert.throws(() => assertCloudinaryAsset({ ...intent, mime: 'video/webm' }, asset));
  assert.throws(() => assertCloudinaryAsset({ ...intent, purpose: 'image' }, asset));
  for (const value of [null, [], Object.create(asset)]) assert.throws(() => assertCloudinaryAsset(intent, value));
});

test('Cloudinary completed images and raw CVs enforce purpose, MIME, format and their smaller limits', () => {
  const imageId = `utibe-portfolio/photo/${id}`;
  const imageIntent = { purpose: 'photo' as const, publicId: imageId, size: 10 * MB, mime: 'image/jpeg' };
  const imageAsset = { public_id: imageId, type: 'authenticated', resource_type: 'image', bytes: imageIntent.size, format: 'jpg' };
  assert.deepEqual(assertCloudinaryAsset(imageIntent, imageAsset), { format: 'jpg', resourceType: 'image', mime: 'image/jpeg' });
  assert.throws(() => assertCloudinaryAsset({ ...imageIntent, size: 10 * MB + 1 }, { ...imageAsset, bytes: 10 * MB + 1 }));
  assert.throws(() => assertCloudinaryAsset(imageIntent, { ...imageAsset, format: 'png' }));
  assert.throws(() => assertCloudinaryAsset(imageIntent, { ...imageAsset, format: 'svg' }));
  const cvId = `utibe-portfolio/cv/${id}.pdf`;
  const cvIntent = { purpose: 'cv' as const, publicId: cvId, size: 100, mime: 'application/pdf' };
  const cvAsset = { public_id: cvId, type: 'authenticated', resource_type: 'raw', bytes: 100 };
  assert.deepEqual(assertCloudinaryAsset(cvIntent, cvAsset), { format: 'pdf', resourceType: 'raw', mime: 'application/pdf' });
  assert.throws(() => assertCloudinaryAsset(cvIntent, { ...cvAsset, format: 'exe' }));
  assert.throws(() => assertCloudinaryAsset(cvIntent, { ...cvAsset, format: 123 }));
  const unsuffixed = `utibe-portfolio/cv/${id}`;
  assert.deepEqual(assertCloudinaryAsset({ ...cvIntent, publicId: unsuffixed }, { ...cvAsset, public_id: unsuffixed, format: 'pdf' }), { format: 'pdf', resourceType: 'raw', mime: 'application/pdf' });
  assert.throws(() => assertCloudinaryAsset({ ...cvIntent, publicId: unsuffixed }, { ...cvAsset, public_id: unsuffixed }));
});
