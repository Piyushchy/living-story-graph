import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// SINGLE=1 inlines everything into one html file (handy for sharing a demo).
export default defineConfig({
  plugins: [react(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  resolve: { alias: { '@core': at('../packages/core/src/index.js'), '@data': process.env.DATA ?? at('../data') } }, // DATA=/path/to/story to load another story
  // `npm run dev` here + `npm start` in server/ (port 3001): /api goes to the server
  server: { fs: { allow: [at('..')] }, proxy: { '/api': 'http://localhost:3001' } },
});
