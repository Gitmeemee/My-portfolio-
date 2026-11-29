import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const filename = path.join(process.cwd(), '.env.local');
let contents = '';
try { contents = await readFile(filename, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
if (/^FIREBASE_PROJECT_ID=.+/m.test(contents)) {
  console.log('Firebase settings already exist. Local settings were left unchanged.');
} else {
  if (/^PORTFOLIO_LOCAL_MODE=/m.test(contents)) contents = contents.replace(/^PORTFOLIO_LOCAL_MODE=.*$/m, 'PORTFOLIO_LOCAL_MODE=true');
  else contents += '\nPORTFOLIO_LOCAL_MODE=true\n';
  await writeFile(filename, contents, { mode: 0o600 });
  console.log('Laptop preview enabled. Run npm run dev, open /admin and choose your private password.');
  console.log('Your work is saved in .local on this laptop. Online publishing needs Firebase and Cloudinary.');
}
