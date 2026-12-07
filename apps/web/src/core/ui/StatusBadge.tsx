// StatusBadge: a small label for a state (sealed, sent, waiting). Micro 12 px text is for badges only (spec 6.2).
import type { ReactNode } from 'react';
import { cx } from './cx';

/** Colour family of the badge. Meaning must also be in the words, never in colour alone. */
export type BadgeTone = 'neutral' | 'success' | 'warn' | 'danger' | 'info';

const TONES: Record<BadgeTone, string> = {
  neutral: 'border border-edge bg-surface text-muted',
  success: 'bg-primary-soft text-primary',
  warn: 'bg-[var(--warn-bg)] text-accent-ink',
  danger: 'bg-[var(--danger-bg)] text-danger',
  info: 'border border-primary bg-surface text-primary',
};

/** Props: tone, optional leading icon, the (translated) text. */
export interface StatusBadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A pill-shaped status label. */
export function StatusBadge({ tone = 'neutral', icon, children, className }: StatusBadgeProps) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-ui text-xs font-semibold', TONES[tone], className)}>
      {icon}
      {children}
    </span>
  );
}
