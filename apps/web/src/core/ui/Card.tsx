// Card (spec 6.2): surface, 16 px radius, soft shadow. `interactive` adds the desktop `lift`.
import { motion, type HTMLMotionProps } from 'framer-motion';
import { useMotion } from '../theme/motion';
import { cx } from './cx';

/** Props: div attributes plus `interactive` for clickable cards. */
export type CardProps = HTMLMotionProps<'div'> & { interactive?: boolean };

/** A white rounded panel for grouped content. */
export function Card({ interactive, className, ...rest }: CardProps) {
  const m = useMotion();
  return (
    <motion.div
      {...(interactive ? m.lift : {})}
      className={cx('rounded-card border border-line bg-surface p-4 shadow-soft md:p-6', interactive && 'cursor-pointer', className)}
      {...rest}
    />
  );
}
