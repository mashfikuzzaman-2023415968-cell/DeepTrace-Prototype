// Card (spec 6.2, redesign brief 8): a 20 px rounded panel with a soft navy-tinted shadow. `interactive` adds the
// desktop `lift`. `tone` picks the surface: every tone is opaque, so text never sits on a moving or see-through layer.
import { motion, type HTMLMotionProps } from 'framer-motion';
import { useMotion } from '../theme/motion';
import { CARD_TONES, type CardTone } from './cardTones';
import { cx } from './cx';

export type { CardTone };


/** Props: div attributes plus `interactive` for clickable cards and an optional surface `tone`. */
export type CardProps = HTMLMotionProps<'div'> & { interactive?: boolean; tone?: CardTone };

/** A rounded panel for grouped content. */
export function Card({ interactive, tone = 'surface', className, ...rest }: CardProps) {
  const m = useMotion();
  return (
    <motion.div
      {...(interactive ? m.lift : {})}
      className={cx('rounded-card border p-4 shadow-soft md:p-6', CARD_TONES[tone], interactive && 'cursor-pointer', className)}
      {...rest}
    />
  );
}
