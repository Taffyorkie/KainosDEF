/**
 * Vite configuration — React plugin, and optional local API proxy for Lambda development.
 * @module vite.config
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    /**
     * Proxy API routes to a local Lambda for offline development.
     * Usage: sam local start-api --port 3001 (or equivalent local runner)
     * This proxy only applies to `vite dev` — it does not affect the production build.
     * When VITE_API_BASE_URL is set, IS_LIVE_API=true and the app calls the API URL directly.
     */
    proxy: {
      '/projects':    { target: 'http://localhost:3001', changeOrigin: true },
      '/pillars':     { target: 'http://localhost:3001', changeOrigin: true },
      '/raidd':       { target: 'http://localhost:3001', changeOrigin: true },
      '/actions':     { target: 'http://localhost:3001', changeOrigin: true },
      '/audits':      { target: 'http://localhost:3001', changeOrigin: true },
      '/reports':     { target: 'http://localhost:3001', changeOrigin: true },
      '/config':      { target: 'http://localhost:3001', changeOrigin: true },
      '/ai':          { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
});
