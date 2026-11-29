import 'server-only';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { adminAuth, firebaseConfigured } from './firebase-admin';
import { localEnabled, readLocal, changeLocal } from './local-store';
import { HttpError, isLoopback } from './http';
export const SESSION_COOKIE = 'utibe-session';
export const SESSION_SECONDS = 60 * 60 * 24;
type LocalAuth = { salt: string; hash: string; secret: string; version: number } | null;
export const readLocalAuth = () => readLocal<LocalAuth>('auth', () => null);
export const ownerAllowed = (uid: string) => (process.env.ADMIN_UIDS ?? '').split(',').map(s => s.trim()).filter(Boolean).includes(uid);
export async function localLogin(password: string, request: Request) {
  if (!localEnabled() || !isLoopback(request)) throw new HttpError(403, 'Local administration is available only on this laptop.');
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) throw new HttpError(400, 'Use a password between 12 and 128 characters.');
  const credentials = await changeLocal<LocalAuth>('auth', () => null, current => {
    if (current) return current;
    const salt = randomBytes(16).toString('hex');
    return { salt, hash: scryptSync(password, salt, 64).toString('hex'), secret: randomBytes(48).toString('hex'), version: 1 };
  });
  if (!credentials) throw new HttpError(500, 'The local account could not be created.');
  const actual = scryptSync(password, credentials.salt, 64);
  if (!timingSafeEqual(actual, Buffer.from(credentials.hash, 'hex'))) throw new HttpError(401, 'The password is incorrect.');
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_SECONDS * 1000, version: credentials.version })).toString('base64url');
  return payload + '.' + createHmac('sha256', credentials.secret).update(payload).digest('base64url');
}
export async function authenticated(request?: Request): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  try {
    if (firebaseConfigured()) {
      const claims = await adminAuth().verifySessionCookie(token, true);
      return ownerAllowed(claims.uid);
    }
    if (!localEnabled() || (request && !isLoopback(request))) return false;
    const credentials = await readLocalAuth();
    if (!credentials) return false;
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return false;
    const expected = Buffer.from(createHmac('sha256', credentials.secret).update(payload).digest('base64url'));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return parsed.exp > Date.now() && parsed.version === credentials.version;
  } catch { return false; }
}
export async function requireAdmin(request: Request) {
  if (!await authenticated(request)) throw new HttpError(401, 'Sign in to manage your portfolio.');
}
export async function invalidateLocalSessions() { await changeLocal<LocalAuth>('auth', () => null, c => c ? { ...c, version: c.version + 1 } : null); }
