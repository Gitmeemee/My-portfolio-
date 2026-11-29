import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
export const localEnabled = () => process.env.PORTFOLIO_LOCAL_MODE === 'true' && !process.env.VERCEL && !process.env.CF_PAGES;
export const dataDirectory = () => path.resolve(process.env.PORTFOLIO_DATA_DIR || path.join(process.cwd(), '.local'));
let queue: Promise<unknown> = Promise.resolve();
export async function readLocal<T>(name: string, fallback: () => T): Promise<T> {
  try { return JSON.parse(await readFile(path.join(dataDirectory(), name + '.json'), 'utf8')) as T; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback(); throw e; }
}
export function changeLocal<T>(name: string, fallback: () => T, change: (value: T) => T | Promise<T>): Promise<T> {
  const operation = queue.then(async () => {
    const next = await change(await readLocal(name, fallback));
    await mkdir(dataDirectory(), { recursive: true });
    const destination = path.join(dataDirectory(), name + '.json');
    await writeFile(destination + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    await rename(destination + '.tmp', destination);
    return next;
  });
  queue = operation.catch(() => undefined);
  return operation;
}
