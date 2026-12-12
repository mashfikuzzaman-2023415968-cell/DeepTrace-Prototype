import type { Config } from 'tailwindcss';

// Colours are CSS variables defined in src/core/theme/tokens.css (spec 6.1). Never use raw hex in modules.
// Colours are CSS variables (core/theme/tokens.css). `<alpha-value>` lets opacity modifiers such as `bg-surface/80`
// work on them: Tailwind fills it with 1, or with the modifier, and color-mix applies it.
const v = (name: string) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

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
        danger: { DEFAULT: v('danger'), bg: v('danger-bg') },
        peach: v('peach'),
        sun: v('sun'),
        coral: { DEFAULT: v('coral'), ink: v('accent-ink'), light: v('coral-light') },
        mint: v('mint'),
        // The Quiet Dawn palette (core/theme/tokens.css)
        harbor: v('harbor'),
        indigo: v('indigo'),
        iris: { DEFAULT: v('iris'), ink: v('iris-ink') },
        lilac: v('lilac'),
        porcelain: v('porcelain'),
        silver: v('silver'),
        plum: v('plum'),
        periwinkle: v('periwinkle'),
        success: { DEFAULT: v('success'), bg: v('success-bg') },
        warning: { DEFAULT: v('warning'), bg: v('warn-bg') },
        info: { DEFAULT: v('info'), bg: v('info-bg') },
      },
      // Gradients are images, not colours: no <alpha-value> wrapper (color-mix around a gradient is invalid CSS).
      backgroundImage: {
        'first-light': 'var(--gradient-first-light)',
        midnight: 'var(--gradient-midnight)',
        embrace: 'var(--gradient-embrace)',
        clarity: 'var(--gradient-clarity)',
        'coral-thread': 'var(--gradient-coral-thread)',
        'blue-hour': 'var(--gradient-blue-hour)',
      },
      borderRadius: { input: '12px', card: '20px', panel: '24px', hero: '28px' },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        ui: ['var(--font-ui)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(15 53 102 / .05), 0 10px 28px -14px rgb(15 53 102 / .18)',
        lift: '0 2px 4px rgb(15 53 102 / .06), 0 24px 44px -20px rgb(15 53 102 / .34)',
        glow: '0 0 0 1px rgb(212 107 115 / .18), 0 18px 40px -18px rgb(212 107 115 / .45)',
      },
      transitionTimingFunction: { dawn: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      animation: { drift: 'dt-drift 14s ease-in-out infinite', 'drift-slow': 'dt-drift 20s ease-in-out infinite', marquee: 'dt-marquee 40s linear infinite' },
      maxWidth: { app: '720px', site: '1200px' },
    },
  },
  plugins: [],
} satisfies Config;
