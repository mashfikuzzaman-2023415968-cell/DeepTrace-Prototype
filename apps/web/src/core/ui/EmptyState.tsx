// EmptyState: what a list says before there is anything in it. One calm sentence and an optional next action, over a
// faint Horizon (redesign brief 5): an empty list is a quiet start, never an alarm.
import type { ReactNode } from 'react';
import { Horizon } from '../graphics/motifs';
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
    <div className={cx('relative flex flex-col items-center gap-2 overflow-hidden rounded-card border border-line bg-surface px-6 pb-20 pt-10 text-center shadow-soft', className)}>
      <Horizon className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-80" />
      {icon && (
        <div aria-hidden className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-porcelain text-primary shadow-soft">
          {icon}
        </div>
      )}
      <h2 className="relative font-display text-xl font-semibold text-ink">{title}</h2>
      {body && <p className="relative max-w-sm font-ui text-base text-muted">{body}</p>}
      {action && <div className="relative mt-2">{action}</div>}
    </div>
  );
}
