import test from 'node:test';
import assert from 'node:assert/strict';
import { checkMagic, uploadLimits, validateFile } from '../src/lib/uploads';

test('uploads accept supported MP4, image and PDF files within their limits', () => {
  assert.equal(validateFile('video', 'reel.MP4', uploadLimits.video, 'video/mp4'), 'video');
  assert.equal(validateFile('thumbnail', 'still.png', 100, 'image/png'), 'thumbnail');
  assert.equal(validateFile('image', 'artwork.JPG', uploadLimits.image, 'image/jpeg'), 'image');
  assert.equal(validateFile('photo', 'portrait.webp', 100, 'image/webp'), 'photo');
  assert.equal(validateFile('cv', 'Utibe-Paul.pdf', 100, 'application/pdf'), 'cv');
});

test('uploads reject zero, negative, non-finite and oversized files', () => {
  for (const size of [0, -1, NaN, Infinity, uploadLimits.video + 1]) {
    assert.throws(() => validateFile('video', 'reel.mp4', size, 'video/mp4'));
  }
  assert.throws(() => validateFile('photo', 'portrait.jpg', uploadLimits.photo + 1, 'image/jpeg'));
});

test('uploads require an allowed purpose, extension and MIME type together', () => {
  for (const input of [
    ['other', 'file.mp4', 'video/mp4'], ['video', 'file.exe', 'video/mp4'],
    ['video', 'file.mp4', 'text/html'], ['photo', 'file.svg', 'image/svg+xml'],
    ['cv', 'file.pdf.html', 'application/pdf'], ['cv', 'file.pdf', 'text/html']
  ]) assert.throws(() => validateFile(input[0], input[1], 100, input[2]));
  for (const purpose of ['toString', '__proto__', 'constructor']) {
    assert.throws(() => validateFile(purpose, 'file.mp4', 100, 'video/mp4'), error => {
      return typeof error === 'object' && error !== null && 'status' in error && error.status === 400;
    });
  }
});

test('file signatures reject HTML disguised as a supported upload', () => {
  const html = Buffer.from('<html><script>alert(1)</script></html>');
  for (const purpose of ['video', 'image', 'thumbnail', 'photo', 'cv'] as const) {
    assert.throws(() => checkMagic(purpose, html));
    assert.throws(() => checkMagic(purpose, Buffer.alloc(0)));
  }
});

test('file signatures recognise MP4, JPEG, PNG, WebP and PDF headers', () => {
  assert.doesNotThrow(() => checkMagic('video', Buffer.from([0, 0, 0, 20, 102, 116, 121, 112, 105, 115, 111, 109])));
  assert.doesNotThrow(() => checkMagic('photo', Buffer.from([0xff, 0xd8, 0xff, 0xe0])));
  assert.doesNotThrow(() => checkMagic('thumbnail', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
  assert.doesNotThrow(() => checkMagic('photo', Buffer.from('RIFF0000WEBP', 'ascii')));
  assert.doesNotThrow(() => checkMagic('cv', Buffer.from('%PDF-1.4\n')));
});
