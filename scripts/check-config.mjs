import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export const requiredSettings = ['NEXT_PUBLIC_SITE_URL','NEXT_PUBLIC_FIREBASE_API_KEY','NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN','NEXT_PUBLIC_FIREBASE_APP_ID','FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY','ADMIN_UIDS'];
const cloudinarySettings = ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'];

/** @param {string} [directory] @param {Record<string, string | undefined>} [inherited] */
export async function loadEnvironment(directory = process.cwd(), inherited = process.env) {
  /** @type {Record<string, string | undefined>} */
  const environment = {};
  for (const filename of ['.env', '.env.local']) {
    try { Object.assign(environment, parseEnv(await readFile(path.join(directory, filename), 'utf8'))); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  // An explicitly set process value, even an empty one, takes precedence over files.
  for (const [key, value] of Object.entries(inherited)) if (value !== undefined) environment[key] = value;
  return environment;
}

/** Static checks only; no service credentials are sent or printed. @param {Record<string, string | undefined>} environment */
export function configurationReport(environment, { production = Boolean(environment.VERCEL) } = {}) {
  const cloudinary = cloudinarySettings.every(key => Boolean(environment[key]?.trim()));
  const blobSettings = environment.BLOB_READ_WRITE_TOKEN?.trim() ? ['BLOB_READ_WRITE_TOKEN'] : ['BLOB_STORE_ID', 'BLOB_WEBHOOK_PUBLIC_KEY', environment.VERCEL ? 'VERCEL' : 'VERCEL_OIDC_TOKEN'];
  const blob = blobSettings.every(key => Boolean(environment[key]?.trim()));
  const storage = cloudinary ? 'cloudinary' : blob ? 'blob' : 'unconfigured';
  const settings = [...requiredSettings, ...(cloudinary ? cloudinarySettings : blobSettings)].map(key => ({ key, present: Boolean(environment[key]?.trim()) }));
  const missing = settings.filter(setting => !setting.present).map(setting => setting.key);
  const issues = [];
  if (environment.NEXT_PUBLIC_SITE_URL?.trim()) {
    try {
      const url = new URL(environment.NEXT_PUBLIC_SITE_URL.trim());
      const localHttp = !production && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !localHttp) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
    } catch { issues.push('NEXT_PUBLIC_SITE_URL must be an exact HTTPS public origin, or a loopback HTTP origin for local development.'); }
  }
  const serverProject = environment.FIREBASE_PROJECT_ID?.trim();
  const browserProject = environment.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (serverProject && browserProject && serverProject !== browserProject) issues.push('FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_PROJECT_ID must refer to the same project.');
  const projectId = serverProject || browserProject;
  const authDomain = environment.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim().toLowerCase();
  if (authDomain) {
    const validHost = authDomain.length <= 253 && authDomain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
    if (!validHost) issues.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN must be a bare hostname without a URL scheme or path.');
    else if (projectId && authDomain.endsWith('.firebaseapp.com') && authDomain !== `${projectId}.firebaseapp.com`) issues.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN does not match the configured Firebase project.');
  }
  if (environment.ADMIN_UIDS?.trim() && !environment.ADMIN_UIDS.split(',').some(uid => uid.trim())) issues.push('ADMIN_UIDS must contain the exact UID of the authorised owner account.');
  return { settings, missing, issues, storage, ok: missing.length === 0 && issues.length === 0 && storage !== 'unconfigured' };
}

async function main() {
  try {
    const environment = await loadEnvironment();
    const report = configurationReport(environment, { production: Boolean(environment.VERCEL) || process.argv.includes('--production') });
    for (const { key, present } of report.settings) console.log(`${present ? 'Present' : 'Missing'}: ${key}`);
    console.log(`Media settings: ${report.storage === 'blob' ? 'private Vercel Blob' : report.storage === 'cloudinary' ? 'Cloudinary' : 'not connected'}`);
    console.log(`Direct contact email settings: ${environment.RESEND_API_KEY?.trim() && environment.CONTACT_FROM_EMAIL?.trim() ? 'present' : 'email-app fallback'}`);
    for (const issue of report.issues) console.log(issue);
    console.log(report.ok ? 'Required settings are present and basic consistency checks passed.' : 'Online setup settings are incomplete or inconsistent.');
    console.log('This is a local settings check, not a service connection test. Verify the owner account, enabled sign-in provider, deployed Firestore rules and media service separately. No secret values were printed.');
    if (!report.ok) process.exitCode = 1;
  } catch {
    console.error('Configuration files could not be read. Check their format and permissions. No secret values were printed.');
    process.exitCode = 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) void main();
