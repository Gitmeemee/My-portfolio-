import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

test('Firebase Auth loads and resolves signing keys without require(esm)', () => {
  // Vercel's instrumented CommonJS loader cannot load ESM via require().
  // Exercise the real dependency path and key conversion, not only its version.
  const result = spawnSync(process.execPath, ['--no-experimental-require-module', '-e', `
    const assert = require('node:assert/strict');
    const { generateKeyPairSync } = require('node:crypto');
    const { getAuth } = require('firebase-admin/auth');
    const jwks = require('jwks-rsa');
    const jwt = require('jsonwebtoken');
    const blob = require('@vercel/blob');
    const blobClient = require('@vercel/blob/client');
    assert.equal(typeof blob.issueSignedToken, 'function');
    assert.equal(typeof blobClient.uploadPresigned, 'function');
    assert.equal(typeof getAuth, 'function');
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const key = { ...publicKey.export({ format: 'jwk' }), kid: 'runtime-test', alg: 'RS256', use: 'sig' };
    const client = jwks({ jwksUri: 'https://example.invalid/jwks', fetcher: async () => ({ keys: [key] }) });
    client.getSigningKey('runtime-test').then(signingKey => {
      const token = jwt.sign({ sub: 'test-owner' }, privateKey, { algorithm: 'RS256', keyid: 'runtime-test' });
      assert.equal(jwt.verify(token, signingKey.getPublicKey(), { algorithms: ['RS256'] }).sub, 'test-owner');
    }).catch(error => { console.error(error); process.exitCode = 1; });
  `], { encoding: 'utf8', timeout: 20_000 });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
