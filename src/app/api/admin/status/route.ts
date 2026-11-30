import { authenticated, readLocalAuth } from '@/lib/auth';
import { firebaseConfigured } from '@/lib/firebase-admin';
import { firebaseClientConfig } from '@/lib/firebase-config';
import { cloudinaryConfigured } from '@/lib/cloudinary';
import { localEnabled } from '@/lib/local-store';
import { isLoopback, json } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const backend = firebaseConfigured();
  const clientConfig = firebaseClientConfig();
  const firebase = backend && Boolean(clientConfig);
  const local = !backend && localEnabled() && isLoopback(request);
  return json({
    authenticated: await authenticated(request), configured: firebase || (local && Boolean(await readLocalAuth())),
    mode: firebase ? 'firebase' : local ? 'local' : 'unconfigured', cloudinary: cloudinaryConfigured(),
    ...(firebase ? { firebase: clientConfig } : {})
  });
}
