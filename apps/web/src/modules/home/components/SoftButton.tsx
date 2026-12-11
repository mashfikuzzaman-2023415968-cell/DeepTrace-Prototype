// The quiet action inside a panel: pale sage with a sage outline. The page's one filled button stays Start privately.
import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/core/ui';

/** A button in the soft look of ButtonLink's `soft`. Defaults to `type="button"`. */
export function SoftButton({ className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-primary bg-primary-faint px-5 py-2 text-center font-ui text-base font-semibold leading-snug text-primary transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:border-edge disabled:bg-surface disabled:text-muted',
        className,
      )}
      {...rest}
    />
  );
}
