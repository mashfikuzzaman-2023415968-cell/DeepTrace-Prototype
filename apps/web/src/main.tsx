// Entry point: theme, fonts and i18n (p0-raisa, found by glob so the spine builds before they exist), then the router.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './core/shells/base.css';
import { buildRouter } from './core/router';

import.meta.glob(['./core/theme/tokens.css', './core/theme/fonts.ts', './core/i18n/index.ts'], { eager: true });

const router = buildRouter(); // once: StrictMode renders twice and each router owns a history listener

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
