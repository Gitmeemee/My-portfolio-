import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';

// Run only against a newly created, isolated local QA data directory.
// The server must have PORTFOLIO_LOCAL_MODE=true and a disposable PORTFOLIO_DATA_DIR.
if (process.env.PORTFOLIO_QA !== '1') throw new Error('Set PORTFOLIO_QA=1 explicitly to run isolated integration tests.');
const base = new URL(process.env.QA_BASE_URL || 'http://127.0.0.1:3000');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || base.protocol !== 'http:') {
  throw new Error('Integration tests are restricted to an HTTP loopback QA server.');
}
let cookie = '';
const password = process.env.QA_PASSWORD || randomBytes(24).toString('base64url');
const id = `qa-${randomUUID()}`;
let checks = 0;
let originalProfile;
let created = false;
let signedIn = false;

async function request(path, { auth = false, method = 'GET', body, origin = base.origin, headers = {}, cookieOverride } = {}) {
  const init = { method, redirect: 'manual', headers: { ...headers } };
  if (method !== 'GET' && method !== 'HEAD') init.headers.Origin = origin;
  if (auth && cookie) init.headers.Cookie = cookie;
  if (cookieOverride !== undefined) init.headers.Cookie = cookieOverride;
  if (body !== undefined) {
    if (body instanceof FormData) init.body = body;
    else { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
  }
  return fetch(new URL(path, base), init);
}
async function expect(path, options, status, label) {
  const response = await request(path, options);
  assert.equal(response.status, status, `${label}: ${response.status} ${await response.clone().text()}`);
  checks++;
  console.log(`PASS ${label}`);
  return response;
}
async function login() {
  const response = await expect('/api/admin/session', { method: 'POST', body: { password } }, 200, 'local owner signs in');
  const cookies = response.headers.getSetCookie();
  const session = cookies.find(value => value.startsWith('utibe-session='));
  assert.ok(session, 'session response sets the owner cookie');
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Strict/i);
  cookie = session.split(';')[0];
  signedIn = true;
}
const at = new Date().toISOString();
let project = {
  id, title: 'Isolated QA project', slug: id, description: 'Integration test fixture. Never publish this QA server.',
  category: 'AI Video Production', tools: ['QA fixture'], date: '2026-11', client: '', credits: '',
  video: null, thumbnail: null, published: false, featured: false, order: 0, createdAt: at, updatedAt: at
};

try {
  const status = await (await expect('/api/admin/status', {}, 200, 'local QA status available')).json();
  assert.equal(status.mode, 'local', 'refusing non-local server');
  assert.equal(status.configured, false, 'refusing an existing account: use a fresh disposable QA data directory');
  assert.equal(status.authenticated, false);
  const publicBefore = await (await request('/api/portfolio')).json();
  assert.equal(publicBefore.projects.length, 0, 'fresh QA seed has no published projects');

  await expect('/api/admin/data', {}, 401, 'anonymous admin data denied');
  await expect('/api/admin/projects', { method: 'POST', body: project }, 401, 'anonymous project creation denied');
  await expect('/api/admin/upload/sign', { method: 'POST', body: {} }, 401, 'anonymous upload signing denied');
  await expect('/api/admin/upload', { method: 'POST' }, 401, 'anonymous direct upload denied');
  await expect('/api/admin/data', { cookieOverride: 'utibe-session=forged.invalid' }, 401, 'forged session denied');
  await expect('/api/admin/session', { method: 'POST', origin: 'https://evil.example', body: { password } }, 403, 'cross-origin account setup denied');
  await login();
  const admin = await (await expect('/api/admin/data', { auth: true }, 200, 'owner can read dashboard data')).json();
  originalProfile = admin.profile;
  assert.deepEqual(admin.projects.map(item => item.id).sort(), ['dog-showcase', 'intro'], 'refusing modified data: use a pristine QA data directory');
  assert.equal(admin.activity.length, 0, 'refusing a previously modified portfolio');
  assert.ok(admin.projects.every(item => !item.published));

  await expect('/api/admin/projects', { auth: true, method: 'POST', body: { ...project, published: true } }, 400, 'project without video cannot publish');
  await expect('/api/admin/projects', { auth: true, origin: 'https://evil.example', method: 'POST', body: project }, 403, 'cross-origin authenticated mutation denied');
  await expect('/api/admin/projects', { auth: true, method: 'POST', body: project }, 201, 'owner creates draft');
  created = true;
  assert.ok(!(await (await request('/api/portfolio')).json()).projects.some(item => item.id === id), 'draft absent from public gallery');
  checks++; console.log('PASS draft hidden from public gallery');
  await expect(`/portfolio/${project.slug}`, {}, 404, 'draft detail page hidden from visitors');

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk1sAAAAASUVORK5CYII=', 'base64');
  const form = new FormData();
  form.set('purpose', 'thumbnail');
  form.set('file', new File([png], 'qa-thumbnail.png', { type: 'image/png' }));
  const uploaded = await (await expect('/api/admin/upload', { auth: true, method: 'POST', body: form }, 201, 'owner uploads thumbnail')).json();
  assert.equal(uploaded.media.kind, 'upload');
  assert.match(uploaded.media.url, /^\/api\/media\/[a-f0-9]{40}$/);
  project = { ...project, thumbnail: uploaded.media };
  await expect(`/api/admin/projects/${id}`, { auth: true, method: 'PATCH', body: project }, 200, 'owner attaches uploaded thumbnail to draft');
  await expect(uploaded.media.url, {}, 404, 'unpublished media hidden from visitors');
  await expect(uploaded.media.url, { auth: true }, 200, 'owner can view draft media');

  project = { ...project, video: { kind: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, published: true, featured: true };
  await expect(`/api/admin/projects/${id}`, { auth: true, method: 'PATCH', body: project }, 200, 'owner publishes video project');
  const publicAfter = await (await request('/api/portfolio')).json();
  assert.equal(publicAfter.projects.find(item => item.id === id)?.published, true);
  assert.equal(publicAfter.projects.find(item => item.id === id)?.thumbnail.url, uploaded.media.url);
  checks++; console.log('PASS published project appears without redeployment');
  await expect(`/portfolio/${project.slug}`, {}, 200, 'published detail page available to visitors');
  await expect(uploaded.media.url, {}, 200, 'published thumbnail available to visitors');
  const ranged = await expect(uploaded.media.url, { headers: { Range: 'bytes=0-7' } }, 206, 'media supports byte ranges');
  assert.equal((await ranged.arrayBuffer()).byteLength, 8);
  assert.match(ranged.headers.get('Content-Range'), /^bytes 0-7\/\d+$/);

  const updatedProfile = { ...originalProfile, headline: 'Isolated QA headline', showreelProjectId: id };
  await expect('/api/admin/profile', { auth: true, method: 'PUT', body: updatedProfile }, 200, 'owner updates profile and showreel');
  const changedPublic = await (await request('/api/portfolio')).json();
  assert.equal(changedPublic.profile.headline, updatedProfile.headline);
  assert.equal(changedPublic.profile.showreelProjectId, id);
  const stored = await (await request('/api/admin/data', { auth: true })).json();
  const reordered = stored.projects.map(item => item.id).reverse();
  await expect('/api/admin/reorder', { auth: true, method: 'POST', body: { ids: reordered } }, 200, 'owner rearranges projects');
  const reorderedData = await (await request('/api/admin/data', { auth: true })).json();
  assert.deepEqual([...reorderedData.projects].sort((a, b) => a.order - b.order).map(item => item.id), reordered);
  await expect('/api/admin/reorder', { auth: true, method: 'POST', body: { ids: [id, id] } }, 400, 'duplicate reorder input rejected');

  project = { ...project, published: false };
  await expect(`/api/admin/projects/${id}`, { auth: true, method: 'PATCH', body: project }, 200, 'owner unpublishes project');
  const unpublished = await (await request('/api/portfolio')).json();
  assert.ok(!unpublished.projects.some(item => item.id === id));
  assert.equal(unpublished.profile.showreelProjectId, null);
  await expect(uploaded.media.url, {}, 404, 'unpublished media immediately becomes private');
  await expect('/api/admin/profile', { auth: true, method: 'PUT', body: originalProfile }, 200, 'owner restores profile');
  await expect(`/api/admin/projects/${id}`, { auth: true, method: 'DELETE' }, 200, 'owner removes test project');
  created = false;
  await expect('/api/admin/logout', { auth: true, method: 'POST' }, 200, 'owner signs out');
  signedIn = false;
  await expect('/api/admin/data', { auth: true }, 401, 'signed-out session no longer grants access');
  await login();
  const persisted = await (await request('/api/admin/data', { auth: true })).json();
  assert.ok(!persisted.projects.some(item => item.id === id));
  assert.equal(persisted.profile.headline, originalProfile.headline);
  checks++; console.log('PASS saved edits persist across owner sessions');
  await expect('/api/admin/logout', { auth: true, method: 'POST' }, 200, 'QA owner session closed');
  signedIn = false;
  console.log(`Integration checks passed: ${checks}. Disposable QA data only.`);
} finally {
  if (signedIn) {
    if (created) await request(`/api/admin/projects/${id}`, { auth: true, method: 'DELETE' }).catch(() => {});
    if (originalProfile) await request('/api/admin/profile', { auth: true, method: 'PUT', body: originalProfile }).catch(() => {});
    await request('/api/admin/logout', { auth: true, method: 'POST' }).catch(() => {});
  }
}
