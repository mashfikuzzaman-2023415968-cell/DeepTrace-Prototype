// Motion presets (spec 6.4) as framer-motion variants. Every variant has a reduced-motion twin: a 0.2 s fade.
import { animate, useReducedMotion, type Variants } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1] as const;
const FADE: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } };

/** The Quiet Dawn easing (redesign brief 18), for framer-motion transitions: cubic-bezier(0.22, 1, 0.36, 1). */
export const EASE_DAWN = EASE;

/** Durations of the brief in seconds: micro-interactions, page transitions, contextual illustrations, sequences. */
export const DUR = { micro: 0.18, page: 0.28, context: 0.9, sequence: 1.8 } as const;

/** Homepage sections on scroll: fade up 16 px, 0.5 s, once (use with `viewport={{ once: true }}`). */
export const reveal: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

/** Parent of card grids, chips and list items: children start 0.06 s apart. */
export const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };

/** Buttons: scale 0.98 on tap. Spread as props: `<motion.button {...press}>`. */
export const press = { whileTap: { scale: 0.98 } } as const;

/** Cards on hover (desktop only, hover never carries meaning): up 2 px with a deeper shadow. */
export const lift = { whileHover: { y: -2, boxShadow: '0 2px 4px rgb(15 53 102 / .06), 0 24px 44px -20px rgb(15 53 102 / .34)' } } as const;

/** Intake steps: slide in 24 px with a fade; pass `custom={-1}` when going Back to reverse the direction. */
export const stepSlide: Variants = {
  hidden: (dir: number = 1) => ({ opacity: 0, x: 24 * dir }),
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
  exit: (dir: number = 1) => ({ opacity: 0, x: -24 * dir, transition: { duration: 0.2 } }),
};

/** The seal moment, at most 1.4 s: `path` draws 0.8 s, `shackle` closes on a spring, `chip` pops. */
export const sealLock = {
  path: { hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 0.8, ease: 'easeInOut' } } },
  shackle: { hidden: { y: -6 }, show: { y: 0, transition: { delay: 0.8, type: 'spring', duration: 0.25, bounce: 0.3 } } },
  chip: { hidden: { opacity: 0, scale: 0.8 }, show: { opacity: 1, scale: 1, transition: { delay: 1.05, duration: 0.3 } } },
} satisfies Record<string, Variants>;

/** Map edges: the stroke draws in 0.6 s; pass the first-seen index as `custom` to keep the order. */
export const edgeDraw: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: (i: number = 0) => ({ pathLength: 1, opacity: 1, transition: { duration: 0.6, delay: i * 0.6 } }),
};

/** Numbers band: animates 0 to `to` over 1.2 s, calling `onUpdate` with whole numbers; returns a stop function. */
export function countUp(to: number, onUpdate: (n: number) => void, reduced = false): () => void {
  if (reduced) {
    onUpdate(to);
    return () => {};
  }
  const controls = animate(0, to, { duration: 1.2, ease: EASE, onUpdate: (v) => onUpdate(Math.round(v)) });
  return () => controls.stop();
}

/** The motion set for this user: the real variants, or with reduced motion every one a 0.2 s fade and sealLock at its end state. */
export function useMotion() {
  const reduced = useReducedMotion() ?? false;
  if (!reduced) return { reduced, reveal, stagger, press, lift, stepSlide, sealLock, edgeDraw };
  const end: Variants = { hidden: { opacity: 1 }, show: { opacity: 1 } };
  return {
    reduced,
    reveal: FADE,
    stagger: FADE,
    press: {},
    lift: {},
    stepSlide: FADE,
    sealLock: { path: { hidden: { pathLength: 1 }, show: { pathLength: 1 } }, shackle: end, chip: end },
    edgeDraw: FADE,
  };
}
