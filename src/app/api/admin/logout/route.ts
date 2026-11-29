import { authenticated, invalidateLocalSessions, SESSION_COOKIE } from '@/lib/auth';
import { firebaseConfigured, adminAuth } from '@/lib/firebase-admin';
import { localEnabled } from '@/lib/local-store';
import { cookies } from 'next/headers';
import { failure, json, sameOrigin } from '@/lib/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (firebaseConfigured()) {
      const session = (await cookies()).get(SESSION_COOKIE)?.value;
      if (session) { try { const user = await adminAuth().verifySessionCookie(session); await adminAuth().revokeRefreshTokens(user.uid); } catch { /* Always clear the browser cookie. */ } }
    } else if (localEnabled() && await authenticated(request)) await invalidateLocalSessions();
    const response = json({ ok: true }); response.cookies.set(SESSION_COOKIE, '', { maxAge: 0, path: '/', httpOnly: true, sameSite: 'strict' }); return response;
  } catch (error) { return failure(error); }
}
