import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Frozen after the scaffold (ownership.yaml "frozen"). Changes go through a contract patch.
export default defineConfig({
  plugins: [
    react(),
    // Manifest "Notes" and the service worker are finished in late P0 (Taeen); registered here so no one edits this file later.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,bin}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024, // nsfwjs model shards and fonts must be precached (NFR-5)
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8000' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
