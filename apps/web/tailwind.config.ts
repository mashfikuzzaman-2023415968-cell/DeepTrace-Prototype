import type { Config } from 'tailwindcss';

// Colours are CSS variables defined in src/core/theme/tokens.css (spec 6.1). Never use raw hex in modules.
const v = (name: string) => `var(--${name})`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { xs: '360px', sm: '430px', md: '768px', lg: '1024px', xl: '1440px' },
    extend: {
      colors: {
        paper: v('paper'),
        surface: v('surface'),
        ink: v('ink'),
        muted: v('ink-muted'),
        line: v('line'),
        edge: v('edge'),
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), soft: v('primary-soft'), faint: v('primary-faint') },
        night: { DEFAULT: v('night'), muted: v('night-muted') },
        accent: { DEFAULT: v('accent'), ink: v('accent-ink') },
        danger: v('danger'),
        navy: v('navy'),
        coral: v('coral'),
      },
      borderRadius: { input: '10px', card: '16px', hero: '28px' },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        ui: ['var(--font-ui)', 'system-ui', 'sans-serif'],
      },
      boxShadow: { soft: '0 1px 2px rgb(16 21 18 / .06), 0 8px 24px rgb(16 21 18 / .07)' },
      maxWidth: { app: '720px', site: '1200px', read: '68ch' },
    },
  },
  plugins: [],
} satisfies Config;
