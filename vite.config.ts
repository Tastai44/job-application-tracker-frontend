import { ServerResponse } from 'node:http';
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { loadEnv, type ProxyOptions } from 'vite';
import { defineConfig } from 'vitest/config';

// The backend sends no CORS headers, so in development the browser talks only to the Vite dev server, which
// forwards API calls to the backend. API_PROXY_TARGET has no VITE_ prefix on purpose: it is read here, in Node,
// and never bundled into client code.
const DEFAULT_PROXY_TARGET = 'http://localhost:5037';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.API_PROXY_TARGET || DEFAULT_PROXY_TARGET;
  const proxyOptions: ProxyOptions = {
    target: proxyTarget,
    changeOrigin: true,
    // When the backend is down, answer 502 problem+json (instead of Vite's empty 500) so the app can show
    // "service unavailable" rather than a generic server error. Registered before Vite's own handler.
    configure: (proxy) => {
      proxy.on('error', (_error, _request, response) => {
        if (!(response instanceof ServerResponse) || response.headersSent) return;
        response.writeHead(502, { 'Content-Type': 'application/problem+json' });
        response.end(
          JSON.stringify({
            title: 'Bad Gateway',
            status: 502,
            detail: `The API at ${proxyTarget} is not reachable. Is the backend running?`,
          }),
        );
      });
    },
  };
  const proxy = { '/api': proxyOptions, '/health': proxyOptions };

  return {
    plugins: [react()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    // Every page is lazy-loaded, so Vite's start-up scan (from index.html) misses their dependencies. It would find
    // them on first visit, re-bundle and reload the page mid-session, dropping clicks (flaky E2E on a cold cache).
    // Scanning all source files up front avoids that. Development only; builds are unaffected.
    optimizeDeps: { entries: ['index.html', 'src/**/*.tsx', '!src/**/*.test.tsx'] },
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, strictPort: true, proxy },
    build: {
      sourcemap: true,
      // No manual vendor chunks: catch-all groups would pull page-only libraries (charts, data grid) into the
      // startup bundle. Rolldown's default splitting follows the lazy route imports instead.
      // The startup chunk (~745 kB, ~235 kB gzip in Phase 2) is the React + MUI + Router + Redux baseline;
      // warn only if it grows well beyond that, which would mean a page-only library leaked into it.
      chunkSizeWarningLimit: 900,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/services/api/schema.d.ts', 'src/main.tsx'],
      },
    },
  };
});
