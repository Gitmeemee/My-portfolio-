import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublicProject, projectHasPublicMediaReference } from '../src/lib/project-media';
import type { Media } from '../src/lib/types';

const image: Media = { kind: 'upload', url: '/api/media/artwork', publicId: 'artwork', resourceType: 'image' };
const cover: Media = { ...image, publicId: 'cover' };

test('draft images and their covers never grant public media access', () => {
  const draft = { published: false, video: null, image, thumbnail: cover };
  assert.equal(isPublicProject(draft), false);
  for (const id of ['artwork', 'cover']) assert.equal(projectHasPublicMediaReference(draft, media => media?.publicId === id), false);
});

test('publishing an image exposes its work and cover, and unpublishing revokes access', () => {
  const project = { published: true, video: null, image, thumbnail: cover };
  assert.equal(isPublicProject(project), true);
  assert.equal(projectHasPublicMediaReference(project, media => media?.publicId === 'artwork'), true);
  assert.equal(projectHasPublicMediaReference(project, media => media?.publicId === 'cover'), true);
  assert.equal(projectHasPublicMediaReference(project, media => media?.publicId === 'unrelated'), false);
  assert.equal(projectHasPublicMediaReference({ ...project, published: false }, () => true), false);
});

test('empty published projects expose no cover and legacy videos still work', () => {
  assert.equal(projectHasPublicMediaReference({ published: true, video: null, thumbnail: cover }, () => true), false);
  assert.equal(isPublicProject({ published: true, video: { kind: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ' } }), true);
});
