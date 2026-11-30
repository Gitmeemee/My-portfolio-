import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { firebaseClientConfig } from '../src/lib/firebase-config';
import { configurationReport, loadEnvironment, requiredSettings } from '../scripts/check-config.mjs';

const clientEnvironment = () => ({
  FIREBASE_PROJECT_ID: 'example-portfolio',
  NEXT_PUBLIC_FIREBASE_API_KEY: 'fake-public-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'example-portfolio.firebaseapp.com',
  NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:fakeapp'
});

test('complete browser configuration returns only public fields', () => {
  const config = firebaseClientConfig({ ...clientEnvironment(), FIREBASE_PRIVATE_KEY: 'fake-private-value', FIREBASE_CLIENT_EMAIL: 'fake-service-account@example.invalid' });
  assert.deepEqual(config, { apiKey: 'fake-public-key', authDomain: 'example-portfolio.firebaseapp.com', projectId: 'example-portfolio', appId: '1:123456789:web:fakeapp' });
  assert.deepEqual(Object.keys(config!), ['apiKey', 'authDomain', 'projectId', 'appId']);
});

test('browser configuration refuses missing or blank required settings', () => {
  for (const key of Object.keys(clientEnvironment())) {
    assert.equal(firebaseClientConfig({ ...clientEnvironment(), [key]: undefined }), null, key);
    assert.equal(firebaseClientConfig({ ...clientEnvironment(), [key]: '   ' }), null, key);
  }
});

test('browser project ID is an optional fallback and must agree with the server project', () => {
  const environment = clientEnvironment();
  assert.equal(firebaseClientConfig({ ...environment, FIREBASE_PROJECT_ID: undefined, NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'example-portfolio' })?.projectId, 'example-portfolio');
  assert.ok(firebaseClientConfig({ ...environment, NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'example-portfolio' }));
  assert.equal(firebaseClientConfig({ ...environment, NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'different-project' }), null);
});

test('browser configuration normalises whitespace and validates auth hostnames', () => {
  const environment = clientEnvironment();
  assert.equal(firebaseClientConfig({ ...environment, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: ' EXAMPLE-PORTFOLIO.FIREBASEAPP.COM ' })?.authDomain, 'example-portfolio.firebaseapp.com');
  assert.equal(firebaseClientConfig({ ...environment, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'auth.example.invalid' })?.authDomain, 'auth.example.invalid');
  for (const authDomain of ['different-project.firebaseapp.com', 'https://auth.example.invalid', 'auth.example.invalid/path', 'auth.example.invalid:443', 'user@auth.example.invalid', 'auth..example.invalid', '-invalid.example']) {
    assert.equal(firebaseClientConfig({ ...environment, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: authDomain }), null, authDomain);
  }
});

test('environment files follow process > .env.local > .env precedence', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'utibe-config-test-'));
  try {
    await writeFile(path.join(directory, '.env'), 'SHARED=base\nFILE_ONLY=base-only\nEMPTY=from-file\n');
    await writeFile(path.join(directory, '.env.local'), 'SHARED=local\nLOCAL_ONLY="local only"\n');
    const files = await loadEnvironment(directory, {});
    assert.equal(files.SHARED, 'local');
    assert.equal(files.FILE_ONLY, 'base-only');
    assert.equal(files.LOCAL_ONLY, 'local only');
    const inherited = await loadEnvironment(directory, { SHARED: 'process', EMPTY: '', LOCAL_ONLY: undefined });
    assert.equal(inherited.SHARED, 'process');
    assert.equal(inherited.EMPTY, '');
    assert.equal(inherited.LOCAL_ONLY, 'local only');
  } finally {
    // Only remove the unique directory created by this test.
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    assert.ok(path.basename(directory).startsWith('utibe-config-test-'));
    await rm(directory, { recursive: true, force: true });
  }
});

test('the settings report distinguishes presence from service verification', () => {
  const environment: Record<string, string | undefined> = Object.fromEntries(requiredSettings.map(key => [key, 'fake-value']));
  Object.assign(environment, clientEnvironment(), { NEXT_PUBLIC_SITE_URL: 'https://portfolio.example.invalid', ADMIN_UIDS: 'fake-owner-uid', BLOB_STORE_ID: 'fake-store', BLOB_WEBHOOK_PUBLIC_KEY: 'fake-public-key', VERCEL_OIDC_TOKEN: 'fake-oidc' });
  const report = configurationReport(environment);
  assert.equal(report.ok, true);
  assert.deepEqual(report.missing, []);
  assert.equal(report.storage, 'blob');
  assert.equal(configurationReport({ ...environment, VERCEL_OIDC_TOKEN: '' }).ok, false);
  assert.equal(configurationReport({ ...environment, VERCEL_OIDC_TOKEN: '', VERCEL: '1' }).ok, true);
  assert.equal(configurationReport({ ...environment, BLOB_STORE_ID: '', CLOUDINARY_CLOUD_NAME: 'fake-cloud', CLOUDINARY_API_KEY: 'fake-key', CLOUDINARY_API_SECRET: 'fake-secret' }).storage, 'cloudinary');
  assert.equal(configurationReport({ ...environment, BLOB_STORE_ID: '', VERCEL_OIDC_TOKEN: '', BLOB_READ_WRITE_TOKEN: 'fake-private-store-token' }).storage, 'blob');
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3000' }).ok, true);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3000' }, { production: true }).ok, false);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_SITE_URL: 'http://other.example.invalid' }).ok, false);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_FIREBASE_API_KEY: '  ' }).ok, false);
  assert.equal(configurationReport({ ...environment, ADMIN_UIDS: ' , ' }).ok, false);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'different-project' }).ok, false);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_SITE_URL: 'https://portfolio.example.invalid/path' }).ok, false);
  assert.equal(configurationReport({ ...environment, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'different-project.firebaseapp.com' }).ok, false);
});
