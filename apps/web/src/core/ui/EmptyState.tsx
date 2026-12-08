// EmptyState: what a list says before there is anything in it. One calm sentence and an optional next action.
import type { ReactNode } from 'react';
import { cx } from './cx';

/** Props: an optional icon, a title, one line of explanation and an optional action (usually a Button). */
export interface EmptyStateProps {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** A centred block for an empty list. It says what will appear here; it never blames and never urges. */
export function EmptyState({ icon, title, body, action, className }: EmptyStateProps) {
  return (
    <div className={cx('flex flex-col items-center gap-2 px-6 py-10 text-center', className)}>
      {icon && (
        <div aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          {icon}
        </div>
      )}
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      {body && <p className="max-w-sm font-ui text-base text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
