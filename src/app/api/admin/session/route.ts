import { adminAuth, firebaseConfigured } from '@/lib/firebase-admin';
import { localLogin, ownerAllowed, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/auth';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    await rateLimit(request, 'login', 10, 15 * 60 * 1000);
    const body = await readJson(request, 16000);
    let cookie: string;
    if (firebaseConfigured()) {
      if (typeof body.idToken !== 'string') throw new HttpError(400, 'Sign in with your administrator account.');
      let claims;
      try { claims = await adminAuth().verifyIdToken(body.idToken, true); } catch { throw new HttpError(401, 'Your sign-in could not be verified.'); }
      if (!ownerAllowed(claims.uid)) throw new HttpError(403, 'This account is not authorised to manage the portfolio.');
      if (Date.now() / 1000 - claims.auth_time > 5 * 60) throw new HttpError(401, 'Please sign in again to continue.');
      cookie = await adminAuth().createSessionCookie(body.idToken, { expiresIn: SESSION_SECONDS * 1000 });
    } else cookie = await localLogin(body.password, request);
    const response = json({ ok: true });
    response.cookies.set(SESSION_COOKIE, cookie, { httpOnly: true, secure: new URL(request.url).protocol === 'https:', sameSite: 'strict', path: '/', maxAge: SESSION_SECONDS });
    return response;
  } catch (error) { return failure(error); }
}
