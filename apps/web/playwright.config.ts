import { defineConfig } from '@playwright/test';

// Two projects (spec 9.2): a phone and a laptop. responsive.spec.ts (P5) adds 360, 430 and 768 itself.
export default defineConfig({
  workers: 2, // one Vite dev server: 8 browsers compiling the 4.6 MB seal model at once time out
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
  projects: [
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 60_000 },
    { command: 'node ../../scripts/py.mjs -m uvicorn app.main:app --app-dir apps/api --port 8000 --no-access-log', url: 'http://localhost:8000/api/health', reuseExistingServer: true, timeout: 60_000 },
  ],
});
