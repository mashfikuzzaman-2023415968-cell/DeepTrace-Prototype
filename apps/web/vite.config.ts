import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Frozen after the scaffold (ownership.yaml "frozen"). Changes go through a contract patch.
export default defineConfig({
  plugins: [
    react(),
    // Installs as a plain "Notes" app (FR-1.1): no brand in the name, icon or colours. main.tsx registers the worker.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: {
        name: 'Notes',
        short_name: 'Notes',
        description: 'Notes',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        background_color: '#F6F3EC',
        theme_color: '#F6F3EC',
        icons: [
          { src: '/icons/notes-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/notes-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/notes.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,bin}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024, // nsfwjs model shards and fonts must be precached (NFR-5)
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  optimizeDeps: { include: ['@xyflow/react'] }, // pre-bundled: else the first map load on a fresh dev server reloads the page and locks the vault
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8000' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
