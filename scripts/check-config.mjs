import { readFile } from 'node:fs/promises';
let environment = { ...process.env };
for (const filename of ['.env', '.env.local']) {
  try {
    const text = await readFile(filename, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const match = /^([A-Z_]+)=(.*)$/.exec(line.trim());
      if (match && !environment[match[1]]) environment[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2');
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const required = ['NEXT_PUBLIC_SITE_URL','NEXT_PUBLIC_FIREBASE_API_KEY','NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN','NEXT_PUBLIC_FIREBASE_APP_ID','FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY','ADMIN_UIDS','CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'];
const missing = required.filter(key => !environment[key]);
for (const key of required) console.log(`${environment[key] ? 'Configured' : 'Missing'}: ${key}`);
console.log(`Direct contact email: ${environment.RESEND_API_KEY && environment.CONTACT_FROM_EMAIL ? 'configured' : 'email-app fallback'}`);
if (missing.length) { console.log('Online setup is incomplete. No secret values were printed.'); process.exitCode = 1; }
else if (!environment.NEXT_PUBLIC_SITE_URL.startsWith('https://')) { console.log('Use the exact HTTPS public URL before deployment.'); process.exitCode = 1; }
else console.log('Required deployment settings are present. Verify each service connection before launch.');
