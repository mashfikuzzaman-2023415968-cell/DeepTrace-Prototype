// Field (spec 6.3 rule 6): label above, hint and error tied to the control with aria-describedby.
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

/** What Field hands to its control so the label, hint and error are announced. */
export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

/** Props: label, optional hint and error, and a render function for the control. */
export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: (control: FieldControlProps) => ReactNode;
  className?: string;
}

/** Wraps any control with its label, hint and error. */
export function Field({ label, hint, error, children, className }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="font-ui text-base font-medium text-ink">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="font-ui text-sm text-muted">
          {hint}
        </p>
      )}
      {children({ id, 'aria-describedby': describedBy, ...(error ? { 'aria-invalid': true as const } : {}) })}
      {error && (
        <p id={errId} role="alert" className="font-ui text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** A 16 px text input with a visible `edge` border (never `line`, which is too faint for a control). */
export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'min-h-11 w-full rounded-input border border-edge bg-surface px-3 py-2 font-ui text-base text-ink aria-[invalid=true]:border-danger',
        className,
      )}
      {...rest}
    />
  );
}
