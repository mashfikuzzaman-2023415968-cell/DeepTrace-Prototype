// Button (spec 6.3): at least 44 px, labels wrap to two lines rather than truncate, `press` motion.
import { motion, type HTMLMotionProps } from 'framer-motion';
import { useMotion } from '../theme/motion';
import { cx } from './cx';

/** Visual role. `ink` is QuickExit's style: ink background, never red. `danger` is outlined, never a red fill. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-surface hover:bg-primary-hover',
  secondary: 'border border-edge bg-surface text-primary hover:bg-primary-soft',
  ghost: 'bg-transparent text-primary hover:bg-primary-soft',
  danger: 'border border-danger bg-surface text-danger',
  ink: 'bg-ink text-paper',
};

/** Props: every button attribute plus a variant and an optional full-width block. */
export type ButtonProps = HTMLMotionProps<'button'> & { variant?: ButtonVariant; block?: boolean };

/** The one button of the app. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant = 'primary', block, className, type = 'button', ...rest }: ButtonProps) {
  const m = useMotion();
  return (
    <motion.button
      type={type}
      {...m.press}
      className={cx(
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-normal rounded-input px-5 py-2 text-center font-ui text-base font-semibold leading-snug transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    />
  );
}
