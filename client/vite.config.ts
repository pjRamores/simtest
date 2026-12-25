import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { LOCAL_DEV_API_PORT } from '@simtest/shared';

// Where the dev API listens. Override with VITE_API_TARGET when the API
// runs elsewhere (e.g. PORT=3002 api); defaults follow the shared dev port.
const apiTarget = process.env.VITE_API_TARGET ?? `http://localhost:${LOCAL_DEV_API_PORT}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    // Pre-transform admin pages so first navigation between admin menus isn't
    // stalled by on-demand compilation (dev only; ignored by the build).
    warmup: {
      clientFiles: ['./src/components/admin/AdminLayout.tsx', './src/pages/admin/*.tsx'],
    },
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      // SEO routes are served by the API in dev (lambda.ts aliases them).
      // Production traffic hits them through Vercel rewrites in vercel.json.
      '/sitemap.xml': { target: apiTarget, changeOrigin: true },
      '/robots.txt': { target: apiTarget, changeOrigin: true },
      '/ads.txt': { target: apiTarget, changeOrigin: true },
      '/app-ads.txt': { target: apiTarget, changeOrigin: true },
    },
  },
});
