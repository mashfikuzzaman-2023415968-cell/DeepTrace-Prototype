// Law-Mate's avatar, the Guardian Orb (Guided Clarity spec 11 and 16). Original SVG drawn from the team logo's parts:
// the navy shield, the coral curve and the small squares, inside a navy-to-indigo orb with a thin coral orbit.
// Decorative (aria-hidden): the button around it carries the name. Colours are CSS variables, never raw hex.
import { motion } from 'framer-motion';
import { useId, type CSSProperties } from 'react';
import { svgId } from '@/core/graphics';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';

/** What the orb shows. `thinking` only while a request is really in flight; `error` is static and neutral. */
export type OrbState = 'rest' | 'thinking' | 'error';

const stop = (name: string, opacity = 1): CSSProperties => ({ stopColor: `var(--${name})`, stopOpacity: opacity });
// The logo's shield, scaled to sit inside the orb (centre 40,40).
const SHIELD = 'M40 25.5 C 44.6 27.5 49.4 28.2 53.5 28.4 C 53.8 41.6 49.4 50 40 55 C 30.6 50 26.2 41.6 26.5 28.4 C 30.6 28.2 35.4 27.5 40 25.5 Z';
// The logo's coral curve, crossing the shield low and to the right.
const CURVE = 'M29.5 47.5 C 35 44.5, 41 49, 46.5 44 S 54 37, 57 38.5';

export interface GuardianOrbProps {
  size: number;
  state?: OrbState;
  /** Pointer over the launcher: the orbit turns a little and the fragments drift. */
  hover?: boolean;
  /** Changes when an answer has arrived: one soft glow, then nothing (no persistent notification). */
  glow?: number;
  /** First appearance: the orb grows out of a coral fragment. */
  emerge?: boolean;
  /** Inside the app: no logo marks (the shield and its curve), so the screen never shows the brand. */
  plain?: boolean;
  className?: string;
}

/** The orb. Every loop stops with reduced motion; `error` never moves. */
export function GuardianOrb({ size, state = 'rest', hover = false, glow = 0, emerge = false, plain = false, className }: GuardianOrbProps) {
  const id = svgId(useId());
  const m = useMotion();
  const still = m.reduced || state === 'error';
  const thinking = state === 'thinking' && !m.reduced;
  const ink = state === 'error' ? 'edge' : 'coral';
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 80 80" width={size} height={size} className={className} style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id={`${id}-body`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" style={stop('night-2')} />
          <stop offset="0.45" style={stop('indigo')} />
          <stop offset="1" style={stop('harbor')} />
        </radialGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" style={stop('coral-light', 0.55)} />
          <stop offset="1" style={stop('coral-light', 0)} />
        </radialGradient>
        <linearGradient id={`${id}-orbit`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={stop(state === 'error' ? 'edge' : 'coral-light', 0.9)} />
          <stop offset="0.55" style={stop(ink)} />
          <stop offset="1" style={stop(state === 'error' ? 'edge' : 'plum', 0.9)} />
        </linearGradient>
      </defs>

      {/* Answer ready: one soft glow behind the orb, keyed so it plays once per answer. */}
      {glow > 0 && !m.reduced && (
        <motion.circle key={glow} cx="40" cy="40" r="38" fill={`url(#${id}-halo)`} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: [0, 0.9, 0], scale: [0.85, 1.05, 1.1] }} transition={{ duration: 1.4, ease: EASE_DAWN }} style={{ transformOrigin: '40px 40px' }} />
      )}

      {/* First appearance: a coral fragment opens into the orb. */}
      {emerge && !m.reduced && (
        <motion.rect x="36" y="36" width="8" height="8" rx="2" style={{ fill: 'var(--coral)', transformOrigin: '40px 40px' }} initial={{ scale: 1, opacity: 1, rotate: 0 }} animate={{ scale: 5, opacity: 0, rotate: 45 }} transition={{ duration: 0.9, ease: EASE_DAWN }} />
      )}

      <motion.g
        initial={emerge && !m.reduced ? { scale: 0.3, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, delay: emerge ? 0.2 : 0, ease: EASE_DAWN }}
        style={{ transformOrigin: '40px 40px' }}
      >
        {/* Back half of the orbit, behind the orb. */}
        <g transform="rotate(-18 40 40)">
          <ellipse cx="40" cy="40" rx="35" ry="11" fill="none" stroke={`url(#${id}-orbit)`} strokeWidth="1.4" opacity="0.45" />
        </g>

        {/* The orb, its soft top light and a thin inner rim. */}
        <circle cx="40" cy="40" r="26" fill={`url(#${id}-body)`} />
        <ellipse cx="32" cy="29" rx="11" ry="6.5" style={{ fill: 'var(--surface)' }} opacity="0.12" />
        <circle cx="40" cy="40" r="25.2" fill="none" style={{ stroke: 'var(--periwinkle)' }} strokeWidth="0.6" opacity="0.45" />

        {/* The logo's shield, as a light contour, with two calm points of light. */}
        {/* Plain (in the app): a soft inner ring and a calm coral arc instead of the logo's shield and curve. */}
        {plain
          ? <circle cx="40" cy="40" r="15" fill="none" style={{ stroke: 'var(--periwinkle)' }} strokeWidth="1.2" opacity="0.7" />
          : <path d={SHIELD} fill="none" style={{ stroke: 'var(--periwinkle)' }} strokeWidth="1.6" strokeLinejoin="round" />}
        <circle cx="35.6" cy="37.5" r="1.7" style={{ fill: 'var(--surface)' }} opacity="0.92" />
        <circle cx="44.4" cy="37.5" r="1.7" style={{ fill: 'var(--surface)' }} opacity="0.92" />
        <path d={plain ? 'M33 45 Q 40 49.5 47 45' : CURVE} fill="none" style={{ stroke: `var(--${state === 'error' ? 'edge' : 'coral'})` }} strokeWidth="1.8" strokeLinecap="round" />

        {/* Front half of the orbit: a dash travels along it only while a question is being answered. */}
        <g transform="rotate(-18 40 40)">
          <motion.path
            d="M5 40 A 35 11 0 0 0 75 40"
            fill="none"
            stroke={`url(#${id}-orbit)`}
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={thinking ? '38 62' : '100 0'}
            animate={thinking ? { strokeDashoffset: [0, -100] } : { strokeDashoffset: 0 }}
            transition={thinking ? { duration: 1.8, ease: 'linear', repeat: Infinity } : { duration: 0.3 }}
          />
        </g>

        {/* Digital fragments on the orbit (the logo's squares); they drift a few degrees on hover, never on their own. */}
        <motion.g
          animate={{ rotate: hover && !still ? 10 : 0 }}
          transition={{ duration: 0.6, ease: EASE_DAWN }}
          style={{ transformOrigin: '40px 40px' }}
        >
          <rect x="70.5" y="27" width="4.6" height="4.6" rx="1.2" style={{ fill: `var(--${ink})` }} transform="rotate(12 72.8 29.3)" />
          <rect x="6" y="47" width="3.6" height="3.6" rx="1" style={{ fill: 'var(--iris)' }} transform="rotate(-10 7.8 48.8)" />
          <rect x="63" y="54" width="3" height="3" rx="0.8" style={{ fill: 'var(--periwinkle)' }} />
        </motion.g>
      </motion.g>
    </svg>
  );
}
