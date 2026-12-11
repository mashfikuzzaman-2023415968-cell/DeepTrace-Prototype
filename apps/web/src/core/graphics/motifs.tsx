// The Quiet Dawn motif library (brief 5): original SVG, drawn here, local, decorative and hidden from screen readers.
// Every form is derived from the team logo: the shield (Sanctuary Layers), the flowing coral curve (Coral Thread),
// the scattered coral squares (Trace Fragments), plus a river-and-dawn Horizon. Colours come from CSS variables
// (core/theme/tokens.css), so nothing here holds a raw colour of its own.
import { motion } from 'framer-motion';
import { useId, type CSSProperties } from 'react';
import { EASE_DAWN } from '../theme/motion';
import { svgId, useLoop } from './useLoop';

const v = (name: string): CSSProperties => ({ stopColor: `var(--${name})` });

/* ------------------------------------------------------------------------------------------------------------ */
/* Coral Thread: a flowing coral-to-lavender ribbon (continuity, agency, connection).                             */
/* ------------------------------------------------------------------------------------------------------------ */

// Two shapes with the same commands, so the ribbon can breathe between them on a slow loop.
const THREAD_A = 'M-20 170 C 120 60, 250 230, 400 130 S 650 30, 820 90';
const THREAD_B = 'M-20 150 C 140 90, 260 200, 400 120 S 640 60, 820 70';
const HAIR_A = 'M-20 186 C 130 90, 260 240, 410 150 S 660 60, 820 116';
const HAIR_B = 'M-20 170 C 150 110, 270 214, 410 140 S 650 84, 820 98';

/** Props: `flow` lets the ribbon breathe on a slow, pausable loop; `draw` draws it in once (on a real event). */
export interface CoralThreadProps { className?: string; flow?: boolean; draw?: boolean; thin?: boolean }

/** The signature ribbon. Decorative: `flow` only in hero and editorial places (brief 18, "Living Coral Thread"). */
export function CoralThread({ className, flow = false, draw = false, thin = false }: CoralThreadProps) {
  const id = svgId(useId());
  const [ref, running] = useLoop<SVGSVGElement>();
  const breathe = flow && running;
  return (
    <svg ref={ref} aria-hidden="true" focusable="false" viewBox="0 0 800 240" preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id={`${id}-t`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ ...v('coral-light'), stopOpacity: 0 }} />
          <stop offset="0.18" style={v('coral-light')} />
          <stop offset="0.55" style={v('coral')} />
          <stop offset="1" style={{ ...v('plum'), stopOpacity: 0.85 }} />
        </linearGradient>
        <linearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ ...v('iris'), stopOpacity: 0 }} />
          <stop offset="0.4" style={{ ...v('iris'), stopOpacity: 0.7 }} />
          <stop offset="1" style={{ ...v('lilac'), stopOpacity: 0.2 }} />
        </linearGradient>
      </defs>
      <motion.path
        d={THREAD_A}
        fill="none"
        stroke={`url(#${id}-t)`}
        strokeWidth={thin ? 6 : 14}
        strokeLinecap="round"
        initial={draw ? { pathLength: 0 } : false}
        animate={breathe ? { d: [THREAD_A, THREAD_B, THREAD_A], pathLength: 1 } : { d: THREAD_A, pathLength: 1 }}
        transition={breathe ? { d: { duration: 24, ease: 'easeInOut', repeat: Infinity }, pathLength: { duration: 1.2, ease: EASE_DAWN } } : { duration: 1.2, ease: EASE_DAWN }}
      />
      <motion.path
        d={HAIR_A}
        fill="none"
        stroke={`url(#${id}-h)`}
        strokeWidth={1.5}
        strokeLinecap="round"
        initial={draw ? { pathLength: 0 } : false}
        animate={breathe ? { d: [HAIR_A, HAIR_B, HAIR_A], pathLength: 1 } : { d: HAIR_A, pathLength: 1 }}
        transition={breathe ? { d: { duration: 30, ease: 'easeInOut', repeat: Infinity }, pathLength: { duration: 1.4, ease: EASE_DAWN, delay: 0.15 } } : { duration: 1.4, ease: EASE_DAWN, delay: 0.15 }}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Sanctuary Layers: nested translucent shields (layers of protection around evidence).                          */
/* ------------------------------------------------------------------------------------------------------------ */

// The logo's shield, in a 200 x 220 box: a soft crown and a rounded point.
const SHIELD = 'M100 8 C 128 20, 160 24, 188 26 C 190 118, 160 176, 100 210 C 40 176, 10 118, 12 26 C 40 24, 72 20, 100 8 Z';
const LAYER_SCALE = [1, 0.84, 0.69, 0.55];

/** Props: how many layers have formed (0 to 4) and whether a document sits at the centre. */
export interface SanctuaryLayersProps { formed?: number; total?: number; className?: string; document?: boolean; sealed?: boolean }

/**
 * Layers of protection. Pass `formed` from real processing stages: layer i appears only when stage i is done
 * (brief 11, "Sanctuary Formation"). Decorative uses leave `formed` at its default, all layers.
 */
export function SanctuaryLayers({ formed, total = 4, className, document = true, sealed = false }: SanctuaryLayersProps) {
  const id = svgId(useId());
  const n = Math.min(total, LAYER_SCALE.length);
  const shown = formed ?? n;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="-10 -10 220 240" className={className}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ ...v('surface'), stopOpacity: 0.85 }} />
          <stop offset="0.6" style={{ ...v('porcelain'), stopOpacity: 0.55 }} />
          <stop offset="1" style={{ ...v('lilac'), stopOpacity: 0.5 }} />
        </linearGradient>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={v('iris')} />
          <stop offset="1" style={v('coral')} />
        </linearGradient>
      </defs>
      {LAYER_SCALE.slice(0, n).map((s, i) => {
        // outermost layer last formed: stage 0 forms the innermost layer, wrapping outwards
        const order = n - 1 - i;
        const on = order < shown;
        return (
          <motion.path
            key={i}
            d={SHIELD}
            fill={`url(#${id}-g)`}
            stroke={`url(#${id}-s)`}
            strokeWidth={i === 0 ? 1.6 : 1.1}
            strokeOpacity={0.55 + i * 0.1}
            style={{ transformOrigin: '100px 110px', transformBox: 'view-box' }}
            initial={false}
            animate={on ? { opacity: 1, scale: s } : { opacity: 0, scale: s * 1.08 }}
            transition={{ duration: 0.9, ease: EASE_DAWN, delay: on ? 0.08 * order : 0 }}
          />
        );
      })}
      {document && <DocumentGlyph x={62} y={62} w={76} h={96} sealed={sealed} />}
    </svg>
  );
}

/** A page with a folded corner and a few lines, drawn inside another SVG (used by Sanctuary Layers and the pack). */
export function DocumentGlyph({ x, y, w, h, sealed = false, lines = 4 }: { x: number; y: number; w: number; h: number; sealed?: boolean; lines?: number }) {
  const fold = w * 0.22;
  return (
    <g>
      <path
        d={`M${x} ${y + 6} q0 -6 6 -6 H${x + w - fold} L${x + w} ${y + fold} V${y + h - 6} q0 6 -6 6 H${x + 6} q-6 0 -6 -6 Z`}
        style={{ fill: 'var(--surface)', stroke: 'var(--primary)', strokeOpacity: 0.35 }}
        strokeWidth={1.2}
      />
      <path d={`M${x + w - fold} ${y} V${y + fold} H${x + w}`} fill="none" style={{ stroke: 'var(--primary)', strokeOpacity: 0.35 }} strokeWidth={1.2} />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={x + 12} y={y + 22 + i * 13} width={(w - 24) * (i === lines - 1 ? 0.55 : 1)} height={4} rx={2} style={{ fill: 'var(--primary)', opacity: 0.16 }} />
      ))}
      <motion.circle
        cx={x + w - 16}
        cy={y + h - 16}
        r={7}
        style={{ fill: 'var(--coral)' }}
        initial={false}
        animate={{ scale: sealed ? 1 : 0, opacity: sealed ? 1 : 0 }}
        transition={{ duration: 0.5, ease: EASE_DAWN }}
      />
    </g>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Trace Fragments: rounded digital squares that align into structure (loading, evidence, distribution).         */
/* ------------------------------------------------------------------------------------------------------------ */

// Deterministic scatter (no Math.random: the same picture on every render and in every screenshot).
const SCATTER: [number, number, number][] = [
  [18, 22, 14], [62, 8, 9], [96, 34, 12], [140, 14, 7], [30, 70, 8], [118, 78, 10], [160, 52, 13], [74, 96, 6],
  [8, 112, 10], [150, 116, 8], [104, 132, 12], [52, 140, 9],
];
const TONES = ['coral', 'coral-light', 'coral', 'plum', 'coral', 'iris', 'coral-light', 'coral', 'plum', 'coral', 'coral-light', 'iris'];

/** Props: `aligned` moves the fragments into a tidy grid (on a real event); `float` lets them drift (decorative). */
export interface TraceFragmentsProps { aligned?: boolean; count?: number; float?: boolean; className?: string; columns?: number }

/** Scattered coral squares from the logo; `aligned` = "Fragments into Clarity" (brief 18). */
export function TraceFragments({ aligned = false, count = 9, float = false, className, columns = 3 }: TraceFragmentsProps) {
  const [ref, running] = useLoop<SVGSVGElement>();
  const n = Math.min(count, SCATTER.length);
  const rows = Math.ceil(n / columns);
  return (
    <svg ref={ref} aria-hidden="true" focusable="false" viewBox="0 0 180 160" className={className}>
      {SCATTER.slice(0, n).map(([x, y, s], i) => {
        const gx = 90 - (columns * 22) / 2 + (i % columns) * 22 + 2;
        const gy = 80 - (rows * 22) / 2 + Math.floor(i / columns) * 22 + 2;
        const size = aligned ? 18 : s;
        return (
          <motion.rect
            key={i}
            rx={size * 0.28}
            width={size}
            height={size}
            style={{ fill: `var(--${aligned ? (i % 4 === 0 ? 'coral' : 'primary') : TONES[i]})`, opacity: aligned ? (i % 4 === 0 ? 0.9 : 0.18 + (i % 3) * 0.12) : 0.55 + (i % 4) * 0.12 }}
            initial={false}
            animate={aligned ? { x: gx, y: gy } : float && running ? { x, y: [y, y - 6, y] } : { x, y }}
            transition={aligned
              ? { duration: 0.9, ease: EASE_DAWN, delay: i * 0.05 }
              : float && running ? { y: { duration: 6 + (i % 5), repeat: Infinity, ease: 'easeInOut' }, x: { duration: 0.6 } } : { duration: 0.6, ease: EASE_DAWN }}
          />
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Horizon: layered river curves and dawn light (clarity, available next steps).                                 */
/* ------------------------------------------------------------------------------------------------------------ */

/** Props: `lit` spreads the dawn light once, on a genuine completion ("Quiet Horizon", brief 18). */
export function Horizon({ lit = false, className }: { lit?: boolean; className?: string }) {
  const id = svgId(useId());
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" className={className}>
      <defs>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="1" r="0.75">
          <stop offset="0" style={{ ...v('peach'), stopOpacity: 1 }} />
          <stop offset="0.45" style={{ ...v('coral-light'), stopOpacity: 0.35 }} />
          <stop offset="1" style={{ ...v('paper'), stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <motion.ellipse
        cx={200}
        cy={150}
        rx={220}
        ry={120}
        fill={`url(#${id}-sun)`}
        style={{ transformOrigin: '200px 150px', transformBox: 'view-box' }}
        initial={false}
        animate={{ scale: lit ? 1.15 : 0.7, opacity: lit ? 1 : 0.55 }}
        transition={{ duration: 1.2, ease: EASE_DAWN }}
      />
      <path d="M0 118 C 70 104, 130 128, 200 116 S 330 100, 400 112 V160 H0 Z" style={{ fill: 'var(--lilac)', opacity: 0.85 }} />
      <path d="M0 132 C 80 120, 150 142, 230 130 S 340 122, 400 130 V160 H0 Z" style={{ fill: 'var(--porcelain)', opacity: 0.95 }} />
      <path d="M0 146 C 90 138, 170 154, 250 146 S 350 140, 400 146 V160 H0 Z" style={{ fill: 'var(--surface)' }} />
      <path d="M0 124 C 70 112, 130 134, 200 122 S 330 106, 400 118" fill="none" style={{ stroke: 'var(--coral)', opacity: 0.5 }} strokeWidth={1.2} strokeDasharray="7 6" />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Woven details: Jamdani-inspired diamond lattice and a Nakshi Kantha running stitch. Subtle, never a pattern  */
/* behind body text at more than a whisper.                                                                       */
/* ------------------------------------------------------------------------------------------------------------ */

/** A fine diamond lattice (Jamdani-inspired), for the corner of a panel. */
export function JamdaniLattice({ className, tone = 'iris' }: { className?: string; tone?: 'iris' | 'coral' | 'periwinkle' }) {
  const id = svgId(useId());
  return (
    <svg aria-hidden="true" focusable="false" className={className}>
      <defs>
        <pattern id={`${id}-p`} width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M14 3 L25 14 L14 25 L3 14 Z" fill="none" style={{ stroke: `var(--${tone})` }} strokeWidth="0.9" />
          <circle cx="14" cy="14" r="1.6" style={{ fill: `var(--${tone})` }} />
          <circle cx="0" cy="0" r="1" style={{ fill: `var(--${tone})` }} />
          <circle cx="28" cy="0" r="1" style={{ fill: `var(--${tone})` }} />
          <circle cx="0" cy="28" r="1" style={{ fill: `var(--${tone})` }} />
          <circle cx="28" cy="28" r="1" style={{ fill: `var(--${tone})` }} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-p)`} />
    </svg>
  );
}

/** A Nakshi Kantha running stitch: a gently waving dashed line, used as a section divider. */
export function KanthaStitch({ className, tone = 'coral' }: { className?: string; tone?: 'coral' | 'iris' | 'periwinkle' }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 600 12" preserveAspectRatio="none" className={className}>
      <path d="M0 6 C 50 1, 100 11, 150 6 S 250 1, 300 6 S 400 11, 450 6 S 550 1, 600 6" fill="none" style={{ stroke: `var(--${tone})` }} strokeWidth="1.6" strokeDasharray="9 7" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Layered Pages: three soft pages, offset like a file being put together (legal guidance, the evidence pack).   */
/* ------------------------------------------------------------------------------------------------------------ */

/**
 * Three pages on an Embrace glow. `assemble` slides them into one neat stack once, as the screen opens; with
 * reduced motion (or without `assemble`) they sit stacked. Decorative: the screen's words carry the meaning.
 */
export function LayeredPages({ className, assemble = false }: { className?: string; assemble?: boolean }) {
  const id = svgId(useId());
  const PAGES: [number, number, number][] = [[-14, 8, -6], [10, -4, 5], [0, 0, 0]]; // dx, dy, rotate when loose
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 180 120" className={className}>
      <defs>
        <radialGradient id={`${id}-g`} cx="50%" cy="55%" r="55%">
          <stop offset="0" style={{ stopColor: 'var(--peach)', stopOpacity: 0.95 }} />
          <stop offset="0.6" style={{ stopColor: 'var(--lilac)', stopOpacity: 0.5 }} />
          <stop offset="1" style={{ stopColor: 'var(--lilac)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="66" rx="86" ry="54" fill={`url(#${id}-g)`} />
      {PAGES.map(([dx, dy, r], i) => (
        <motion.g
          key={i}
          style={{ transformOrigin: '90px 60px', transformBox: 'view-box' }}
          initial={assemble ? { x: dx * 2.2, y: dy * 2.2 + 10, rotate: r * 2, opacity: 0 } : false}
          animate={{ x: dx, y: dy, rotate: r, opacity: 1 }}
          transition={{ duration: 0.9, ease: EASE_DAWN, delay: 0.12 * i }}
        >
          <DocumentGlyph x={62} y={14} w={56} h={74} lines={3} sealed={i === PAGES.length - 1} />
        </motion.g>
      ))}
    </svg>
  );
}
