// Copies the production build (dist/) to the repository root so GitHub Pages
// can serve it straight from the branch: dist/dev.html -> index.html, dist/assets -> assets/.
import { cpSync, rmSync, existsSync, writeFileSync, readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
if (!existsSync(new URL('dev.html', dist))) throw new Error('Run `vite build` first (dist/dev.html missing).');
rmSync(new URL('assets', root), { recursive: true, force: true });
cpSync(new URL('assets', dist), new URL('assets', root), { recursive: true });
writeFileSync(new URL('index.html', root), readFileSync(new URL('dev.html', dist)));
writeFileSync(new URL('.nojekyll', root), '');
console.log('Site copied to index.html + assets/');
