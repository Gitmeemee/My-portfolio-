export type FirebaseClientConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

type Environment = Record<string, string | undefined>;

/** Public browser settings only. This does not verify a Firebase connection. */
export function firebaseClientConfig(env: Environment = process.env): FirebaseClientConfig | null {
  const apiKey = env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim().toLowerCase();
  const appId = env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();
  const serverProject = env.FIREBASE_PROJECT_ID?.trim();
  const browserProject = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const projectId = serverProject || browserProject;

  if (!apiKey || !authDomain || !appId || !projectId) return null;
  if (serverProject && browserProject && serverProject !== browserProject) return null;

  // Firebase expects a bare auth hostname, including when a custom domain is used.
  if (!authDomain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null;
  if (authDomain.length > 253) return null;
  if (authDomain.endsWith('.firebaseapp.com') && authDomain !== `${projectId}.firebaseapp.com`) return null;

  return { apiKey, authDomain, projectId, appId };
}
