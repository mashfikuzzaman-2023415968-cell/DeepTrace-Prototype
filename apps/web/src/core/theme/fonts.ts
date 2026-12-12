// Self-hosted fonts (spec 6.2, redesign brief 6): only the weights we use, bundled by Vite. No CDN, no remote font
// request. Manrope and IBM Plex Mono load their Latin subset only (English display and technical data).
import '@fontsource/manrope/latin-600.css'; // display, en
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import '@fontsource/ibm-plex-mono/latin-400.css'; // hashes, codes, technical data
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/noto-serif-bengali/600.css'; // display, bn
import '@fontsource/noto-serif-bengali/700.css';
import '@fontsource/hind-siliguri/400.css'; // UI, bn
import '@fontsource/hind-siliguri/500.css';
import '@fontsource/hind-siliguri/600.css';

/** The font families tokens.css names, for code that measures or draws text (canvas, PDF). */
export const FONT_FAMILIES = {
  en: { display: 'Manrope', ui: 'Inter' },
  bn: { display: 'Noto Serif Bengali', ui: 'Hind Siliguri' },
} as const;
