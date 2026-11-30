import assert from 'node:assert/strict';
import test from 'node:test';
import { sameOrigin } from '../src/lib/http';

test('local Firebase preview accepts its own origin while rejecting cross-site writes', () => {
  const previous = { site: process.env.NEXT_PUBLIC_SITE_URL, vercel: process.env.VERCEL, pages: process.env.CF_PAGES };
  try {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://utibepaul.vercel.app';
    delete process.env.VERCEL; delete process.env.CF_PAGES;
    const request = (origin: string, fetchSite = 'same-origin') => new Request('http://127.0.0.1:3000/api/admin/profile', { headers: { origin, 'sec-fetch-site': fetchSite } });
    assert.doesNotThrow(() => sameOrigin(request('http://127.0.0.1:3000')));
    assert.throws(() => sameOrigin(request('https://other.example')));
    assert.throws(() => sameOrigin(request('http://127.0.0.1:3000', 'cross-site')));
    process.env.VERCEL = '1';
    assert.throws(() => sameOrigin(request('http://127.0.0.1:3000')));
    assert.doesNotThrow(() => sameOrigin(new Request('https://utibepaul.vercel.app/api/admin/profile', { headers: { origin: 'https://utibepaul.vercel.app' } })));
  } finally {
    for (const [key, value] of [['NEXT_PUBLIC_SITE_URL', previous.site], ['VERCEL', previous.vercel], ['CF_PAGES', previous.pages]]) {
      if (value === undefined) delete process.env[key!]; else process.env[key!] = value;
    }
  }
});
