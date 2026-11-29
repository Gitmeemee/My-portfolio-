import { authenticated, readLocalAuth } from '@/lib/auth';
import { firebaseConfigured } from '@/lib/firebase-admin';
import { cloudinaryConfigured } from '@/lib/cloudinary';
import { localEnabled } from '@/lib/local-store';
import { isLoopback, json } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const firebase = firebaseConfigured();
  const local = !firebase && localEnabled() && isLoopback(request);
  return json({
    authenticated: await authenticated(request), configured: firebase || (local && Boolean(await readLocalAuth())),
    mode: firebase ? 'firebase' : local ? 'local' : 'unconfigured', cloudinary: cloudinaryConfigured(),
    ...(firebase ? { firebase: { apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '', authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '', projectId: process.env.FIREBASE_PROJECT_ID ?? '', appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '' } } : {})
  });
}
