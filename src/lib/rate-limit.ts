import 'server-only';
import { createHash } from 'node:crypto';
import { database, firebaseConfigured } from './firebase-admin';
import { changeLocal, localEnabled } from './local-store';
import { HttpError } from './http';
type Entry = { count: number; until: number };
const memory = new Map<string, Entry>();
export async function rateLimit(request: Request, group: string, max: number, windowMs: number) {
  // Vercel supplies x-forwarded-for; a local-only server uses a single shared bucket.
  const ip = process.env.VERCEL ? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown' : 'local';
  const id = createHash('sha256').update(`${group}:${ip}`).digest('hex');
  const now = Date.now();
  const increment = (entry?: Entry) => ({ count: entry && entry.until > now ? entry.count + 1 : 1, until: entry && entry.until > now ? entry.until : now + windowMs });
  let entry: Entry;
  if (firebaseConfigured()) {
    entry = await database().runTransaction(async tx => {
      const ref = database().doc(`rateLimits/${id}`); const snapshot = await tx.get(ref);
      const next = increment(snapshot.data() as Entry | undefined); tx.set(ref, next); return next;
    });
  } else if (localEnabled()) {
    const state = await changeLocal<Record<string, Entry>>('limits', () => ({}), all => ({ ...Object.fromEntries(Object.entries(all).filter(([,v]) => v.until > now)), [id]: increment(all[id]) }));
    entry = state[id];
  } else { entry = increment(memory.get(id)); memory.set(id, entry); }
  if (entry.count > max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
}
