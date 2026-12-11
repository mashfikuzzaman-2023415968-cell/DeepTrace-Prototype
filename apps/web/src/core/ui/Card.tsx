// Card (spec 6.2, redesign brief 8): a 20 px rounded panel with a soft navy-tinted shadow. `interactive` adds the
// desktop `lift`. `tone` picks the surface: every tone is opaque, so text never sits on a moving or see-through layer.
import { motion, type HTMLMotionProps } from 'framer-motion';
import { useMotion } from '../theme/motion';
import { cx } from './cx';

/**
 * Surface tones: `surface` white (default); `clarity` porcelain blue for evidence and analysis; `embrace` peach for
 * support and consent; `sanctuary` lilac for gentle guidance; `observatory` deep navy for technical canvases.
 */
export type CardTone = 'surface' | 'clarity' | 'embrace' | 'sanctuary' | 'observatory';

const TONES: Record<CardTone, string> = {
  surface: 'border-line bg-surface text-ink',
  clarity: 'border-porcelain bg-[color-mix(in_srgb,var(--porcelain)_55%,var(--surface))] text-ink',
  embrace: 'border-peach bg-[color-mix(in_srgb,var(--peach)_45%,var(--surface))] text-ink',
  sanctuary: 'border-lilac bg-[color-mix(in_srgb,var(--lilac)_50%,var(--surface))] text-ink',
  observatory: 'border-night bg-night text-paper',
};

/** Props: div attributes plus `interactive` for clickable cards and an optional surface `tone`. */
export type CardProps = HTMLMotionProps<'div'> & { interactive?: boolean; tone?: CardTone };

/** A rounded panel for grouped content. */
export function Card({ interactive, tone = 'surface', className, ...rest }: CardProps) {
  const m = useMotion();
  return (
    <motion.div
      {...(interactive ? m.lift : {})}
      className={cx('rounded-card border p-4 shadow-soft md:p-6', TONES[tone], interactive && 'cursor-pointer', className)}
      {...rest}
    />
  );
}
