import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// a shared link needs full addresses for its picture: VITE_SITE=https://... when building
const site = (process.env.VITE_SITE ?? '').replace(/\/$/, '');

export default defineConfig({
  plugins: [react(), { name: 'site-address', transformIndexHtml: (html) => html.replaceAll('%SITE%', site) }],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 700 },
  test: { include: ['tests/{unit,db,api}/**/*.test.ts'], testTimeout: 20000, hookTimeout: 60000 },
});
