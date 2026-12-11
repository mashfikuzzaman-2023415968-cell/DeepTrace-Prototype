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
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), soft: v('primary-soft') },
        night: { DEFAULT: v('night'), muted: v('night-muted') },
        accent: { DEFAULT: v('accent'), ink: v('accent-ink') },
        danger: v('danger'),
        peach: v('peach'),
        sun: v('sun'),
        coral: v('coral'),
        mint: v('mint'),
      },
      borderRadius: { input: '10px', card: '16px', hero: '28px' },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        ui: ['var(--font-ui)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(14 77 58 / .05), 0 8px 24px -12px rgb(14 77 58 / .16)',
        lift: '0 2px 4px rgb(14 77 58 / .06), 0 22px 40px -18px rgb(14 77 58 / .32)',
      },
      animation: { drift: 'dt-drift 14s ease-in-out infinite', 'drift-slow': 'dt-drift 20s ease-in-out infinite', marquee: 'dt-marquee 40s linear infinite' },
      maxWidth: { app: '720px', site: '1200px' },
    },
  },
  plugins: [],
} satisfies Config;
