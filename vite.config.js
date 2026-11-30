import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Source entry is dev.html. `npm run site` builds it and copies the result to
// index.html + assets/ at the repository root, which GitHub Pages serves
// directly when its source is "Deploy from a branch".
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    assetsInlineLimit: 0,
    rollupOptions: { input: resolve(import.meta.dirname, 'dev.html') },
  },
  optimizeDeps: { entries: ['dev.html'] },
  server: { host: true },
});
