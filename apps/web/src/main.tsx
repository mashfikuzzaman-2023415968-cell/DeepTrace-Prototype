// Entry point: Tailwind, theme and fonts, i18n, the dev/demo scenario hook, then the router.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './core/shells/base.css';
import './core/theme/tokens.css';
import './core/theme/fonts';
import './core/i18n';
import './core/demo/dev'; // installs window.__dt only in dev or with ?demo=1
import { buildRouter } from './core/router';

const router = buildRouter(); // once: StrictMode renders twice and each router owns a history listener

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
