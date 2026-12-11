// Button (spec 6.3): at least 44 px, labels wrap to two lines rather than truncate, `press` motion.
import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { useMotion } from '../theme/motion';
import { cx } from './cx';

/** Visual role. `ink` is QuickExit's style: ink background, never red. `danger` is outlined, never a red fill. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'group relative overflow-hidden bg-primary text-surface shadow-soft hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-lift',
  secondary: 'border border-edge bg-surface text-primary hover:bg-primary-soft',
  ghost: 'bg-transparent text-primary hover:bg-primary-soft',
  danger: 'border border-danger bg-surface text-danger',
  ink: 'bg-ink text-paper',
};

/** Props: every button attribute plus a variant and an optional full-width block. */
export type ButtonProps = HTMLMotionProps<'button'> & { variant?: ButtonVariant; block?: boolean };

/** The one button of the app. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant = 'primary', block, className, type = 'button', children, ...rest }: ButtonProps) {
  const m = useMotion();
  return (
    <motion.button
      type={type}
      {...m.press}
      className={cx(
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-normal rounded-input px-5 py-2 text-center font-ui text-base font-semibold leading-snug transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {/* Primary only: a soft light sweeps across on hover. Decorative, so hidden from screen readers. */}
      {variant === 'primary' && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-surface opacity-20 transition-transform duration-700 group-hover:translate-x-[420%]" />
      )}
      {children as ReactNode}
    </motion.button>
  );
}
