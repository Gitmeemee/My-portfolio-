import { readFile, writeFile } from 'node:fs/promises';
import { createPrivateKey } from 'node:crypto';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectId = 'utibe-paul-portfolio';
const publicKeys = ['NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID'];

export function validateServiceAccount(account) {
  if (account?.type !== 'service_account' || account.project_id !== projectId) throw new Error('Choose a service-account JSON file from the utibe-paul-portfolio project.');
  if (typeof account.client_email !== 'string' || !account.client_email.endsWith(`@${projectId}.iam.gserviceaccount.com`)) throw new Error('The service account must belong to the portfolio project.');
  try {
    if (createPrivateKey(account.private_key).asymmetricKeyType !== 'rsa') throw new Error();
  } catch { throw new Error('The service-account file does not contain a valid RSA private key.'); }
  return account;
}

export function serializeEnvironment(environment) {
  return '# Private local configuration. Never commit or share this file.\n' + Object.entries(environment).map(([key, value]) => {
    if (!/^[A-Z][A-Z0-9_]*$/.test(key)) throw new Error('The environment file contains an unsupported setting name.');
    const text = String(value);
    for (const quote of ["'", '"']) {
      if (text.includes(quote)) continue;
      const line = `${key}=${quote}${text}${quote}`;
      if (parseEnv(line)[key] === text) return line;
    }
    throw new Error('The environment file contains a value that cannot be preserved safely. Configuration was left unchanged.');
  }).join('\n') + '\n';
}

async function readEnvironment(filename) {
  try { return parseEnv(await readFile(filename, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}

async function main() {
  const argument = process.argv[2];
  if (!argument) {
    console.log('Usage: npm.cmd run connect:firebase -- "C:\\path\\to\\service-account.json" [owner-email]');
    console.log('Use --public-only instead of a file to copy the supplied public web settings only.');
    return;
  }
  const directory = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
  const filename = path.join(directory, '.env.local');
  const environment = await readEnvironment(filename);
  serializeEnvironment(environment);
  const sample = await readEnvironment(path.join(directory, '.env.example'));
  if (environment.FIREBASE_PROJECT_ID && environment.FIREBASE_PROJECT_ID !== projectId && (environment.FIREBASE_PRIVATE_KEY || environment.FIREBASE_CLIENT_EMAIL)) throw new Error('Existing server credentials belong to another project. Configuration was left unchanged.');
  for (const key of publicKeys) environment[key] = sample[key];
  environment.FIREBASE_PROJECT_ID = projectId;
  environment.NEXT_PUBLIC_SITE_URL ||= environment.PORTFOLIO_LOCAL_MODE === 'true' ? 'http://127.0.0.1:3000' : sample.NEXT_PUBLIC_SITE_URL;

  if (argument !== '--public-only') {
    const ownerEmail = (process.argv[3] || 'meemeepaulo@gmail.com').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) throw new Error('Enter a valid owner email address.');
    const account = validateServiceAccount(JSON.parse(await readFile(path.resolve(argument), 'utf8')));
    const [{ cert, initializeApp, deleteApp }, { getAuth }, { getFirestore }] = await Promise.all([
      import('firebase-admin/app'), import('firebase-admin/auth'), import('firebase-admin/firestore')
    ]);
    const app = initializeApp({ credential: cert(account), projectId }, 'portfolio-setup');
    try {
      await getFirestore(app).doc('portfolio/site').get();
      const auth = getAuth(app);
      const previousOwners = (environment.ADMIN_UIDS || '').split(',').map(value => value.trim()).filter(Boolean);
      let owner;
      try { owner = await auth.getUserByEmail(ownerEmail); }
      catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
        if (previousOwners.length) throw new Error('An existing owner allowlist differs from this account. Configuration was left unchanged.');
        owner = await auth.createUser({ email: ownerEmail, displayName: 'Utibe Paul' });
      }
      if (previousOwners.length && (previousOwners.length !== 1 || previousOwners[0] !== owner.uid)) throw new Error('An existing owner allowlist differs from this account. Configuration was left unchanged.');
      if (owner.disabled) throw new Error('The selected owner account is disabled. Configuration was left unchanged.');
      environment.FIREBASE_CLIENT_EMAIL = account.client_email;
      environment.FIREBASE_PRIVATE_KEY = account.private_key;
      environment.ADMIN_UIDS = owner.uid;
      environment.PORTFOLIO_LOCAL_MODE = 'false';
      console.log('Firebase server credentials, database access and owner account verified.');
      console.log('Enable Google sign-in for the owner, or set an owner password in Firebase Authentication.');
    } finally { await deleteApp(app); }
  }
  await writeFile(filename, serializeEnvironment(environment), { mode: 0o600 });
  console.log('Saved Firebase settings to the ignored .env.local file. No secret values were printed.');
  console.log(argument === '--public-only' ? 'Private server credentials and the owner allowlist are still required for online administration.' : 'Deploy the Firestore rules and add these settings securely to Vercel before using online administration.');
  console.log('Private Vercel Blob or Cloudinary must be connected for online file uploads. No build was started.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(error => {
    // Whitelist our local validation messages; service/JSON errors can contain details.
    const safe = /^(Choose a service-account|The service account must|The service-account file does not|The selected owner account|Existing server credentials|An existing owner allowlist|Enter a valid owner|The environment file contains)/.test(error.message || '');
    console.error(safe ? error.message : 'Firebase could not be connected. Check the selected JSON file, project permissions, Authentication setup and Firestore database. No credentials were printed.');
    process.exitCode = 1;
  });
}
