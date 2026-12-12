// Atmosphere and state graphics (brief 4, 7, 18): mesh backdrops for the six gradients, the Trace Loader, the
// brand mark, The Connection (two ribbons) and the analysis planes. All local, decorative unless stated.
import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';
import { EASE_DAWN } from '../theme/motion';
import { cx } from '../ui/cx';
import { svgId, useLoop } from './useLoop';

/** The six gradients of the brief, by name. */
export type Atmosphere = 'first-light' | 'midnight' | 'embrace' | 'clarity' | 'coral-thread' | 'blue-hour';

// Overlapping radial light sources per atmosphere: [left %, top %, size rem, colour token, opacity].
const LIGHTS: Record<Atmosphere, [number, number, number, string, number][]> = {
  'first-light': [[8, -10, 30, 'porcelain', 0.9], [70, 10, 34, 'peach', 0.85], [40, 70, 28, 'lilac', 0.8]],
  midnight: [[75, -20, 32, 'night-2', 0.55], [5, 60, 28, 'primary', 0.6], [55, 85, 20, 'plum', 0.22]],
  embrace: [[80, -10, 28, 'peach', 0.9], [0, 50, 30, 'lilac', 0.8]],
  clarity: [[85, -15, 30, 'porcelain', 0.95], [10, 60, 26, 'lilac', 0.6]],
  'coral-thread': [[70, 0, 24, 'coral-light', 0.7], [10, 60, 24, 'plum', 0.35]],
  'blue-hour': [[80, -30, 30, 'night-2', 0.6], [0, 70, 26, 'indigo', 0.7], [60, 90, 18, 'coral', 0.18]],
};

/**
 * An atmospheric mesh: the named gradient plus slow, overlapping light sources and an optional whisper of grain.
 * Fills its positioned parent; never carries text (text sits on opaque surfaces above it). The drift pauses offscreen,
 * in hidden tabs and with reduced motion.
 */
export function MeshBackdrop({ tone, className, grain = false, still = false }: { tone: Atmosphere; className?: string; grain?: boolean; still?: boolean }) {
  const [ref, running] = useLoop<HTMLDivElement>();
  const id = svgId(useId());
  return (
    <div ref={ref} aria-hidden="true" className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)} style={{ backgroundImage: `var(--gradient-${tone})` }}>
      {LIGHTS[tone].map(([x, y, s, c, o], i) => (
        <div
          key={i}
          className={cx('absolute rounded-full blur-3xl', i % 2 ? 'dt-mesh-b' : 'dt-mesh-a')}
          style={{
            left: `${x}%`, top: `${y}%`, width: `${s}rem`, height: `${s}rem`, opacity: o,
            background: `radial-gradient(circle at 50% 50%, var(--${c}) 0%, transparent 68%)`,
            animationPlayState: running && !still ? 'running' : 'paused',
          }}
        />
      ))}
      {grain && (
        <svg className="absolute inset-0 h-full w-full opacity-[0.06] mix-blend-multiply">
          <filter id={`${id}-n`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /></filter>
          <rect width="100%" height="100%" filter={`url(#${id}-n)`} />
        </svg>
      )}
    </div>
  );
}

/**
 * Trace Loader (brief 18): three or four logo fragments align gently while something real is loading. It is a
 * status: pass the words a screen reader should hear ("Loading", "Reading the picture"). With reduced motion the
 * fragments simply sit in a row.
 */
export function TraceLoader({ label, className, tone = 'light' }: { label: ReactNode; className?: string; tone?: 'light' | 'night' }) {
  const [ref, running] = useLoop<HTMLSpanElement>();
  const offsets = [[-6, 5], [4, -6], [-3, -4], [6, 4]];
  return (
    <span ref={ref} role="status" className={cx('inline-flex items-center gap-3', className)}>
      <span aria-hidden="true" className="flex items-center gap-1">
        {offsets.map(([dx, dy], i) => (
          <motion.span
            key={i}
            className={cx('block h-2.5 w-2.5 rounded-[3px]', i === 1 ? 'bg-coral' : tone === 'night' ? 'bg-periwinkle' : 'bg-primary/70')}
            animate={running ? { x: [dx, 0, 0, dx], y: [dy, 0, 0, dy], opacity: [0.35, 1, 1, 0.35] } : { x: 0, y: 0, opacity: 1 }}
            transition={running ? { duration: 1.8, times: [0, 0.4, 0.7, 1], repeat: Infinity, ease: EASE_DAWN, delay: i * 0.08 } : { duration: 0 }}
          />
        ))}
      </span>
      <span className={cx('font-ui text-sm', tone === 'night' ? 'text-night-muted' : 'text-muted')}>{label}</span>
    </span>
  );
}

/**
 * The team logo mark (CP-11), always on a light backing: the navy wordmark and shield lack contrast on dark
 * (brief 2). Public, partner and demo surfaces only; never inside /app (spec 6.5, the Notes disguise).
 * `reveal` plays a brief coral-fragment assembly around it once; it never delays anything. `bare` drops the backing,
 * for light surfaces only (the PNG is transparent since the team's 512 px cut-out).
 */
export function BrandMark({ size = 40, className, reveal = false, tile = false, bare = false }: { size?: number; className?: string; reveal?: boolean; tile?: boolean; bare?: boolean }) {
  const backing = bare ? '' : tile ? 'rounded-[28%] bg-surface shadow-soft' : 'rounded-full bg-surface';
  return (
    <span className={cx('relative inline-grid shrink-0 place-items-center', backing, className)} style={{ width: size, height: size }}>
      {/* A CSS background, not an <img>: partner and pack pages promise no image elements at all (p3-sara). */}
      <span aria-hidden="true" className="h-[86%] w-[86%] bg-contain bg-center bg-no-repeat" style={{ backgroundImage: 'url(/icons/logo-mark.png)' }} />
      {reveal && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[[-0.3, 0.1], [1.05, 0.15], [1.12, 0.55], [0.9, 1.02], [-0.18, 0.8]].map(([x, y], i) => (
            <motion.span
              key={i}
              className="absolute block rounded-[2px] bg-coral"
              style={{ width: size * 0.09, height: size * 0.09 }}
              initial={{ left: `${x * 100}%`, top: `${y * 100}%`, opacity: 0 }}
              animate={{ left: `${72 + (i % 3) * 6}%`, top: `${22 + i * 9}%`, opacity: [0, 1, 0] }}
              transition={{ duration: 1.1, ease: EASE_DAWN, delay: 0.1 + i * 0.06 }}
            />
          ))}
        </span>
      )}
    </span>
  );
}

/**
 * The Connection (brief 16): two ribbons, the survivor's and the partner's, that stay apart until a real,
 * explicitly authorised step succeeds (`joined`). A Jamdani diamond marks where they meet, on a second real event if
 * given (`met`, for example the partner's acknowledgement). Withdrawing separates them.
 */
export function ConnectionRibbons({ joined, met = joined, className }: { joined: boolean; met?: boolean; className?: string }) {
  const id = svgId(useId());
  const LEFT = 'M0 70 C 70 40, 110 100, 170 70 S 230 55, 250 62';
  const RIGHT = 'M500 70 C 430 100, 390 40, 330 70 S 270 80, 250 62';
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 500 130" className={className}>
      <defs>
        <linearGradient id={`${id}-l`} x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--lilac)' }} /><stop offset="1" style={{ stopColor: 'var(--coral)' }} /></linearGradient>
        <linearGradient id={`${id}-r`} x1="1" x2="0"><stop offset="0" style={{ stopColor: 'var(--porcelain)' }} /><stop offset="1" style={{ stopColor: 'var(--iris)' }} /></linearGradient>
      </defs>
      <motion.path d={LEFT} fill="none" stroke={`url(#${id}-l)`} strokeWidth={9} strokeLinecap="round" initial={false} animate={{ pathLength: joined ? 1 : 0.62 }} transition={{ duration: 1.1, ease: EASE_DAWN }} />
      <motion.path d={RIGHT} fill="none" stroke={`url(#${id}-r)`} strokeWidth={9} strokeLinecap="round" initial={false} animate={{ pathLength: joined ? 1 : 0.62 }} transition={{ duration: 1.1, ease: EASE_DAWN }} />
      <motion.path
        d="M250 50 L262 62 L250 74 L238 62 Z"
        style={{ fill: 'var(--coral)', transformOrigin: '250px 62px', transformBox: 'view-box' }}
        initial={false}
        animate={{ scale: met && joined ? 1 : 0, opacity: met && joined ? 1 : 0, rotate: met && joined ? 0 : -45 }}
        transition={{ duration: 0.6, ease: EASE_DAWN, delay: met && joined ? 0.9 : 0 }}
      />
    </svg>
  );
}

/**
 * Layers of Clarity (brief 12): an Observatory panel of fine grid and translucent analytical planes. `scanning`
 * runs a gentle line only while a real analysis runs; `done` aligns the planes when the real result is in. It shows
 * no finding of its own: the words beside it do.
 */
export function AnalysisPlanes({ state, className }: { state: 'idle' | 'scanning' | 'done'; className?: string }) {
  const id = svgId(useId());
  const [ref, running] = useLoop<SVGSVGElement>();
  const spread = state === 'done' ? 0 : state === 'scanning' ? 1 : 0.6;
  return (
    <svg ref={ref} aria-hidden="true" focusable="false" viewBox="0 0 320 200" className={className}>
      <defs>
        <pattern id={`${id}-grid`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0 H0 V16" fill="none" style={{ stroke: 'var(--periwinkle)', strokeOpacity: 0.16 }} strokeWidth="0.8" />
        </pattern>
        <linearGradient id={`${id}-scan`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--coral)', stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: 'var(--coral)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--coral)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#${id}-grid)`} />
      {[0, 1, 2].map((i) => (
        <motion.path
          key={i}
          d="M110 50 L230 38 L230 150 L110 162 Z"
          style={{ fill: i === 1 ? 'var(--periwinkle)' : 'var(--iris)', fillOpacity: 0.12 + i * 0.05, stroke: 'var(--periwinkle)', strokeOpacity: 0.55 }}
          strokeWidth={1}
          initial={false}
          animate={{ x: (i - 1) * 34 * spread, y: (1 - i) * 8 * spread }}
          transition={{ duration: 0.9, ease: EASE_DAWN }}
        />
      ))}
      {state === 'scanning' && running && (
        <motion.rect x="60" width="200" height="18" fill={`url(#${id}-scan)`} initial={{ y: 30 }} animate={{ y: [30, 160, 30] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} />
      )}
      {/* Done: one quiet line where the planes now meet. Never a tick or a cross: a signal is not a verdict. */}
      {state === 'done' && (
        <motion.path d="M96 176 L224 176" fill="none" style={{ stroke: 'var(--coral)' }} strokeWidth={2} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: EASE_DAWN, delay: 0.5 }} />
      )}
    </svg>
  );
}
