import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { parseEnv } from 'node:util';
import test from 'node:test';
import { serializeEnvironment, validateServiceAccount } from '../scripts/connect-firebase.mjs';

test('private setup values round-trip through dotenv without becoming extra settings', () => {
  const environment = { FIREBASE_PRIVATE_KEY: 'line one\nline two\n', TOKEN: 'contains#hash=value', QUOTED: 'a"b', SINGLE: "owner's", EMPTY: '' };
  assert.deepEqual({ ...parseEnv(serializeEnvironment(environment)) }, environment);
  assert.throws(() => serializeEnvironment({ 'INVALID\nINJECTED': 'value' }));
  assert.throws(() => serializeEnvironment({ UNSUPPORTED: `both'"quotes` }));
});

test('setup accepts only a valid key belonging to the named portfolio project', () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const account = { type: 'service_account', project_id: 'utibe-paul-portfolio', client_email: 'test@utibe-paul-portfolio.iam.gserviceaccount.com', private_key: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString() };
  assert.equal(validateServiceAccount(account), account);
  assert.throws(() => validateServiceAccount({ ...account, project_id: 'another-project' }));
  assert.throws(() => validateServiceAccount({ ...account, client_email: 'test@another-project.iam.gserviceaccount.com' }));
  assert.throws(() => validateServiceAccount({ ...account, private_key: 'invalid-key' }));
});
