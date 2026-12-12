// "Your legal compass" illustration for Know the law (Guided Clarity spec 3 and 4): layered legal documents inside
// protective rings, a coral thread leading from them to a small guiding point, and a few digital fragments. Original,
// local SVG; decorative (aria-hidden). The pages settle once when the section scrolls in; reduced motion shows them still.
import { motion } from 'framer-motion';
import { useId, type CSSProperties } from 'react';
import { DocumentGlyph, svgId } from '@/core/graphics';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';

const stop = (name: string, opacity = 1): CSSProperties => ({ stopColor: `var(--${name})`, stopOpacity: opacity });
const PAGES: [number, number, number][] = [[-30, 14, -9], [26, -8, 7], [0, 0, 0]]; // dx, dy, rotate of each page

/** The illustration. `className` sizes it; it keeps its 4:3 shape. */
export function LawCompassArt({ className }: { className?: string }) {
  const id = svgId(useId());
  const m = useMotion();
  const play = !m.reduced;
  const inView = { once: true, amount: 0.4 } as const;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 400 300" className={className}>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="52%" r="50%">
          <stop offset="0" style={stop('surface', 0.95)} />
          <stop offset="0.55" style={stop('lilac', 0.55)} />
          <stop offset="1" style={stop('lilac', 0)} />
        </radialGradient>
        <linearGradient id={`${id}-thread`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={stop('coral-light', 0)} />
          <stop offset="0.25" style={stop('coral-light')} />
          <stop offset="0.65" style={stop('coral')} />
          <stop offset="1" style={stop('plum', 0.9)} />
        </linearGradient>
      </defs>

      <ellipse cx="200" cy="156" rx="190" ry="138" fill={`url(#${id}-glow)`} />

      {/* Protective rings: they draw in once, the outer one dashed like a guarded boundary. */}
      {[{ r: 118, w: 1.2, dash: '3 7', o: 0.7, c: 'iris' }, { r: 94, w: 1.6, dash: undefined, o: 0.55, c: 'periwinkle' }, { r: 72, w: 1, dash: undefined, o: 0.5, c: 'iris' }].map((ring, i) => (
        <motion.circle
          key={ring.r}
          cx="200"
          cy="152"
          r={ring.r}
          fill="none"
          style={{ stroke: `var(--${ring.c})`, transformOrigin: '200px 152px', transformBox: 'view-box' }}
          strokeWidth={ring.w}
          strokeDasharray={ring.dash}
          opacity={ring.o}
          initial={play ? { pathLength: 0, rotate: -40 } : false}
          whileInView={{ pathLength: 1, rotate: 0 }}
          viewport={inView}
          transition={{ duration: 1.4, delay: 0.1 * i, ease: EASE_DAWN }}
        />
      ))}

      {/* The pages settle into a neat stack: loose facts becoming one clear reading. */}
      {PAGES.map(([dx, dy, r], i) => (
        <motion.g
          key={i}
          style={{ transformOrigin: '200px 150px', transformBox: 'view-box' }}
          initial={play ? { x: dx * 2, y: dy * 2 + 14, rotate: r * 1.8, opacity: 0 } : { x: dx, y: dy, rotate: r }}
          whileInView={{ x: dx, y: dy, rotate: r, opacity: 1 }}
          viewport={inView}
          transition={{ duration: 1, ease: EASE_DAWN, delay: 0.25 + 0.12 * i }}
        >
          <DocumentGlyph x={160} y={96} w={80} h={106} lines={4} sealed={i === PAGES.length - 1} />
        </motion.g>
      ))}

      {/* The coral thread: from behind the pages out to a guiding point (the next step). */}
      <motion.path
        d="M28 236 C 96 250, 120 188, 176 196 S 262 236, 300 176 S 352 92, 372 78"
        fill="none"
        stroke={`url(#${id}-thread)`}
        strokeWidth="5"
        strokeLinecap="round"
        initial={play ? { pathLength: 0 } : false}
        whileInView={{ pathLength: 1 }}
        viewport={inView}
        transition={{ duration: 1.6, delay: 0.5, ease: EASE_DAWN }}
      />
      <motion.g initial={play ? { scale: 0, opacity: 0 } : false} whileInView={{ scale: 1, opacity: 1 }} viewport={inView} transition={{ duration: 0.5, delay: 1.8, ease: EASE_DAWN }} style={{ transformOrigin: '372px 78px', transformBox: 'view-box' }}>
        <circle cx="372" cy="78" r="13" style={{ fill: 'var(--surface)', stroke: 'var(--coral)' }} strokeWidth="2" />
        <path d="M372 69 L376 78 L372 87 L368 78 Z" style={{ fill: 'var(--harbor)' }} />
      </motion.g>

      {/* Digital fragments around the rings. */}
      {[[86, 92, 9, 'coral'], [318, 236, 7, 'iris'], [104, 214, 6, 'periwinkle'], [292, 70, 6, 'coral-light']].map(([x, y, s, c], i) => (
        <motion.rect
          key={i}
          x={x as number}
          y={y as number}
          width={s as number}
          height={s as number}
          rx="1.6"
          style={{ fill: `var(--${c})` }}
          initial={play ? { opacity: 0, y: (y as number) + 10 } : false}
          whileInView={{ opacity: 1, y: y as number }}
          viewport={inView}
          transition={{ duration: 0.6, delay: 1 + 0.12 * i, ease: EASE_DAWN }}
        />
      ))}
    </svg>
  );
}
