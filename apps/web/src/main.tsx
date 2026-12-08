// Entry point: Tailwind, theme and fonts, i18n, the dev/demo scenario hook, the offline worker, then the router.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import './core/shells/base.css';
import './core/theme/tokens.css';
import './core/theme/fonts';
import './core/i18n';
import './core/demo/dev'; // installs window.__dt only in dev or with ?demo=1
import { buildRouter } from './core/router';

registerSW({ immediate: true }); // offline after the first visit (NFR-5); a no-op in dev

const router = buildRouter(); // once: StrictMode renders twice and each router owns a history listener

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
