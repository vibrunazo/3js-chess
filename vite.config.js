import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // works from any folder, also from GitHub Pages
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
