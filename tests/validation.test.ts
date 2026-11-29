import test from 'node:test';
import assert from 'node:assert/strict';
import { contactSchema, mediaSchema, profileSchema, projectSchema } from '../src/lib/validation';
import { initialData } from '../src/lib/seed';

const draft = () => initialData().projects[0];

test('a project may be saved as a draft before its video is uploaded', () => {
  assert.equal(projectSchema.parse(draft()).published, false);
});

test('publishing a project requires video media', () => {
  const result = projectSchema.safeParse({ ...draft(), published: true });
  assert.equal(result.success, false);
  if (!result.success) assert.ok(result.error.issues.some(issue => issue.path[0] === 'video'));
});

test('published projects accept recognised video services', () => {
  for (const video of [
    { kind: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    { kind: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ' },
    { kind: 'youtube', url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' },
    { kind: 'vimeo', url: 'https://vimeo.com/123456789' }
  ]) assert.equal(projectSchema.safeParse({ ...draft(), video, published: true }).success, true);
});

test('media rejects executable URLs, insecure links, lookalike domains and invalid video IDs', () => {
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'http://youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ',
    'https://evil.example/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=invalid'
  ]) assert.equal(mediaSchema.safeParse({ kind: 'youtube', url }).success, false, url);
  assert.equal(mediaSchema.safeParse({ kind: 'vimeo', url: 'https://player.vimeo.com/video/not-a-number' }).success, false);
});

test('uploaded media must carry an upload identifier', () => {
  assert.equal(mediaSchema.safeParse({ kind: 'upload', url: '/api/media/example' }).success, false);
});

test('project schemas reject unknown properties, invalid categories and abusive lengths', () => {
  for (const changes of [
    { category: 'Unrecognised' }, { title: ' ' }, { title: 'a'.repeat(161) },
    { description: 'a'.repeat(6001) }, { slug: '../admin' }, { id: '../../other' },
    { order: -1 }, { order: 1.5 }, { tools: Array.from({ length: 41 }, () => 'Tool') },
    { administrator: true }
  ]) assert.equal(projectSchema.safeParse({ ...draft(), ...changes }).success, false, JSON.stringify(changes));
});

test('public profile links and contact email are validated', () => {
  const profile = initialData().profile;
  assert.equal(profileSchema.safeParse(profile).success, true);
  for (const changes of [
    { email: 'not-an-email' }, { linkedin: 'javascript:alert(1)' },
    { linkedin: 'https://linkedin.com.evil.example/in/person' }, { whatsapp: '<script>' }
  ]) assert.equal(profileSchema.safeParse({ ...profile, ...changes }).success, false);
});

test('contact submissions need a valid reply address and a substantive message', () => {
  const message = { name: 'Recruiter', email: 'recruiter@example.com', subject: 'Project enquiry', message: 'I would like to discuss a new film project.' };
  assert.equal(contactSchema.safeParse(message).success, true);
  assert.equal(contactSchema.safeParse({ ...message, email: 'invalid' }).success, false);
  assert.equal(contactSchema.safeParse({ ...message, message: 'Hi' }).success, false);
});
