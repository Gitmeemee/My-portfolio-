import { HttpError } from './http';
export const uploadLimits = { video: 100 * 1024 * 1024, image: 10 * 1024 * 1024, thumbnail: 10 * 1024 * 1024, photo: 10 * 1024 * 1024, cv: 10 * 1024 * 1024 };
export type Purpose = keyof typeof uploadLimits;
export const formats = { video: ['mp4'], image: ['jpg','jpeg','png','webp'], thumbnail: ['jpg','jpeg','png','webp'], photo: ['jpg','jpeg','png','webp'], cv: ['pdf'] };
export const mimeTypes = { video: ['video/mp4'], image: ['image/jpeg','image/png','image/webp'], thumbnail: ['image/jpeg','image/png','image/webp'], photo: ['image/jpeg','image/png','image/webp'], cv: ['application/pdf'] };
export function validateFile(purpose: string, name: string, size: number, mime: string): Purpose {
  if (!Object.hasOwn(uploadLimits, purpose)) throw new HttpError(400, 'Choose a valid upload type.');
  const kind = purpose as Purpose;
  if (!Number.isFinite(size) || size <= 0 || size > uploadLimits[kind]) throw new HttpError(400, `This file must be smaller than ${uploadLimits[kind] / 1024 / 1024} MB.`);
  if (!formats[kind].includes(name.toLowerCase().split('.').pop() ?? '') || !mimeTypes[kind].includes(mime)) throw new HttpError(400, kind === 'video' ? 'Upload an MP4 video.' : kind === 'cv' ? 'Upload a PDF CV.' : 'Upload a JPEG, PNG or WebP image.');
  return kind;
}
export function checkMagic(purpose: Purpose, bytes: Uint8Array) {
  const buffer = Buffer.from(bytes);
  let valid = false;
  if (purpose === 'video') valid = buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp';
  else if (purpose === 'cv') valid = buffer.subarray(0, 5).toString() === '%PDF-';
  else valid = buffer.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff])) || buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) || (buffer.toString('ascii',0,4) === 'RIFF' && buffer.toString('ascii',8,12) === 'WEBP');
  if (!valid) throw new HttpError(400, 'The file contents do not match a supported format.');
}
