import { defineConfig } from 'vite';

// base relativa: la build funziona ovunque (sottocartelle, GitHub Pages, Netlify, artifact)
export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: { target: 'es2022', assetsInlineLimit: file => file.endsWith('.woff2'), chunkSizeWarningLimit: 1400 },
});
