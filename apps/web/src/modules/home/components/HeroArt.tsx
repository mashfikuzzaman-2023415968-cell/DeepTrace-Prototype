// Hero art: the product in one picture. A sealed original in the centre, copies of the post around it, and kantha
// running stitches tracing each copy back to the seal. Decorative only; token colours; still under reduced motion.
import { motion } from 'framer-motion';
import { useId } from 'react';
import { useMotion } from '@/core/theme/motion';

const SEAL = { x: 300, y: 300 };
// Copies of the post, as the spread map finds them: [x, y, delay]
const COPIES = [
  [110, 140, 0.2],
  [470, 110, 0.5],
  [530, 360, 0.8],
  [420, 520, 1.1],
  [120, 450, 1.4],
] as const;
// Copy-to-copy threads (a repost of a repost)
const LINKS = [[0, 4], [1, 2]] as const;
const SOFT = 'var(--primary-soft)';

/** Copy-card glyph: a small post with two text lines, centred on (x, y). */
function Copy({ x, y, delay, still }: { x: number; y: number; delay: number; still: boolean }) {
  return (
    <motion.g
      initial={still ? false : { opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.6 + delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <rect x={x - 38} y={y - 28} width="76" height="56" rx="10" fill="var(--primary-hover)" />
      <motion.rect
        x={x - 38} y={y - 28} width="76" height="56" rx="10"
        fill={SOFT} fillOpacity="0.07" stroke={SOFT} strokeOpacity="0.45" strokeWidth="1.5"
        animate={still ? undefined : { strokeOpacity: [0.45, 0.9, 0.45] }}
        transition={{ delay: 2 + delay, duration: 2.4, repeat: Infinity, repeatDelay: 3 }}
      />
      <rect x={x - 26} y={y - 16} width="22" height="16" rx="3" fill={SOFT} fillOpacity="0.25" />
      <rect x={x + 2} y={y - 14} width="24" height="4" rx="2" fill={SOFT} fillOpacity="0.4" />
      <rect x={x + 2} y={y - 6} width="16" height="4" rx="2" fill={SOFT} fillOpacity="0.25" />
      <rect x={x - 26} y={y + 8} width="52" height="4" rx="2" fill={SOFT} fillOpacity="0.2" />
    </motion.g>
  );
}

/** A stitched thread between two points; the stitches march towards the seal. */
function Thread({ from, to, delay, still, faint }: { from: readonly number[]; to: readonly number[]; delay: number; still: boolean; faint?: boolean }) {
  const d = `M${from[0]} ${from[1]} Q${(from[0] + to[0]) / 2 + 30} ${(from[1] + to[1]) / 2 - 30} ${to[0]} ${to[1]}`;
  return (
    <g>
      <motion.path
        d={d} fill="none" stroke={SOFT} strokeOpacity={faint ? 0.25 : 0.55} strokeWidth="1.6" strokeLinecap="round"
        strokeDasharray="7 7"
        initial={still ? false : { opacity: 0 }}
        animate={still ? undefined : { opacity: 1, strokeDashoffset: [0, -28] }}
        transition={{
          opacity: { delay: 0.9 + delay, duration: 0.8 },
          strokeDashoffset: { duration: 1.6, repeat: Infinity, ease: 'linear' },
        }}
      />
    </g>
  );
}

/** The animated trace illustration filling its box. */
export function HeroArt({ className }: { className?: string }) {
  const id = useId();
  const { reduced: still } = useMotion();
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 640 640" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.28 }} />
          <stop offset="60%" style={{ stopColor: 'var(--primary)', stopOpacity: 0.15 }} />
          <stop offset="100%" style={{ stopColor: 'var(--primary)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <g transform="translate(20 20)">
        <circle cx={SEAL.x} cy={SEAL.y} r="230" fill={`url(#${id}-glow)`} />

        {/* slow-turning stitched ring around the seal */}
        <motion.circle
          cx={SEAL.x} cy={SEAL.y} r="150" fill="none" stroke={SOFT} strokeOpacity="0.18" strokeWidth="1.4" strokeDasharray="4 8"
          animate={still ? undefined : { rotate: 360 }}
          transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: `${SEAL.x}px ${SEAL.y}px` }}
        />

        {LINKS.map(([a, b]) => (
          <Thread key={`${a}-${b}`} from={COPIES[a]} to={COPIES[b]} delay={COPIES[b][2]} still={still} faint />
        ))}
        {COPIES.map(([x, y, delay]) => (
          <Thread key={`t${x}`} from={[x, y]} to={[SEAL.x, SEAL.y]} delay={delay} still={still} />
        ))}
        {COPIES.map(([x, y, delay]) => (
          <Copy key={`c${x}`} x={x} y={y} delay={delay} still={still} />
        ))}

        {/* sealed ripple, every few seconds */}
        {!still && [0, 1.5].map((d) => (
          <motion.circle
            key={d} cx={SEAL.x} cy={SEAL.y} r="62" fill="none" stroke="var(--accent)" strokeWidth="1.5"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.9], opacity: [0.5, 0] }}
            transition={{ delay: 1.8 + d, duration: 3, repeat: Infinity, ease: 'easeOut' }}
            style={{ transformOrigin: `${SEAL.x}px ${SEAL.y}px` }}
          />
        ))}

        {/* the seal: accent ring draws in, then the padlock */}
        <circle cx={SEAL.x} cy={SEAL.y} r="62" fill="var(--primary-hover)" />
        <motion.circle
          cx={SEAL.x} cy={SEAL.y} r="62" fill="none" stroke="var(--accent)" strokeWidth="3"
          initial={still ? false : { pathLength: 0, rotate: -90 }}
          animate={{ pathLength: 1, rotate: -90 }}
          transition={{ delay: 0.3, duration: 1, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: `${SEAL.x}px ${SEAL.y}px` }}
        />
        <motion.g
          initial={still ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, type: 'spring', stiffness: 260, damping: 18 }}
        >
          <path
            d={`M${SEAL.x - 14} ${SEAL.y - 6} v-10 a14 14 0 0 1 28 0 v10`}
            fill="none" stroke={SOFT} strokeWidth="4" strokeLinecap="round"
          />
          <rect x={SEAL.x - 22} y={SEAL.y - 8} width="44" height="34" rx="7" fill="var(--accent)" />
          <circle cx={SEAL.x} cy={SEAL.y + 6} r="4" fill="var(--primary-hover)" />
          <rect x={SEAL.x - 1.5} y={SEAL.y + 8} width="3" height="8" rx="1.5" fill="var(--primary-hover)" />
        </motion.g>
      </g>
    </svg>
  );
}
