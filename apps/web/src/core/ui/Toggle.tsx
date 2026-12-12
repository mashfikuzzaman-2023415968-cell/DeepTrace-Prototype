// Toggle (Radix Switch): an on/off row for a choice the person makes, such as "include in pack". It is never on by
// itself: `checked` is controlled by the caller (no pre-ticked consent, CLAUDE.md). The label and the switch form one target.
import * as Switch from '@radix-ui/react-switch';
import { useId, type ReactNode } from 'react';
import { cx } from './cx';

/** Props: controlled on/off, the change handler, a label and an optional line under it. */
export interface ToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** A label with a switch on the right. The switch box is 44 px square, so the target is never a thin 24 px track. */
export function Toggle({ checked, onCheckedChange, label, description, disabled, className }: ToggleProps) {
  const id = useId();
  const labelId = `${id}-label`; // the switch is named by its label (it pointed at itself before, so it had no name)
  const descId = description ? `${id}-desc` : undefined;
  return (
    <div className={cx('flex items-center justify-between gap-4', className)}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <label id={labelId} htmlFor={id} className="font-ui text-base font-medium text-ink">
          {label}
        </label>
        {description && (
          <p id={descId} className="font-ui text-sm text-muted">
            {description}
          </p>
        )}
      </div>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-describedby={descId}
        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          aria-hidden
          className={cx(
            'flex h-6 w-11 items-center rounded-full border px-0.5 transition-colors',
            checked ? 'justify-end border-primary bg-primary' : 'justify-start border-edge bg-surface',
          )}
        >
          <Switch.Thumb className="block h-5 w-5 shrink-0 rounded-full bg-primary transition-colors data-[state=checked]:bg-surface" />
        </span>
      </Switch.Root>
    </div>
  );
}
