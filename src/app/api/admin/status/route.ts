import { authenticated, readLocalAuth } from '@/lib/auth';
import { firebaseConfigured } from '@/lib/firebase-admin';
import { firebaseClientConfig } from '@/lib/firebase-config';
import { cloudinaryConfigured } from '@/lib/cloudinary';
import { getCloudinaryUploadLimits } from '@/lib/cloudinary-uploads';
import { blobConfigured } from '@/lib/vercel-blob';
import { localEnabled } from '@/lib/local-store';
import { isLoopback, json } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const backend = firebaseConfigured();
  const clientConfig = firebaseClientConfig();
  const firebase = backend && Boolean(clientConfig);
  const local = !backend && localEnabled() && isLoopback(request);
  const cloudinary = cloudinaryConfigured();
  const signedIn = await authenticated(request);
  return json({
    authenticated: signedIn, configured: firebase || (local && Boolean(await readLocalAuth())),
    mode: firebase ? 'firebase' : local ? 'local' : 'unconfigured', cloudinary,
    storage: cloudinary ? 'cloudinary' : blobConfigured() ? 'blob' : local ? 'local' : 'unconfigured',
    ...(cloudinary && signedIn ? { uploadLimits: await getCloudinaryUploadLimits() } : {}),
    ...(firebase ? { firebase: clientConfig } : {})
  });
}
