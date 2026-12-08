// IconButton: a 44 px square button that shows only an icon, so it always needs a spoken name (`label`).
import type { ReactNode } from 'react';
import { Button, type ButtonProps, type ButtonVariant } from './Button';
import { cx } from './cx';

/** Props: the accessible name (required), a variant and every button attribute. */
export interface IconButtonProps extends Omit<ButtonProps, 'children' | 'variant' | 'block'> {
  label: string;
  variant?: ButtonVariant;
  children: ReactNode;
}

/** A square icon-only button: the same Button with its padding taken out, so the whole 44 px box is target. */
export function IconButton({ label, variant = 'ghost', className, children, ...rest }: IconButtonProps) {
  return (
    <Button variant={variant} aria-label={label} className={cx('!px-0 !py-0 h-11 w-11', className)} {...rest}>
      {children}
    </Button>
  );
}
