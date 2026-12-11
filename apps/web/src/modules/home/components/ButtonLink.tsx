// Links that look like the core Button (classes mirror core/ui/Button.tsx VARIANTS: keep them in step;
// Button is a motion.button with no link mode) (navigation must be a link, not a button, for keyboard and screen readers).
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '@/core/ui';

const BASE = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-input px-5 py-2 text-center font-ui text-base font-semibold leading-snug transition-colors';
const LOOK = {
  primary: 'bg-primary text-surface hover:bg-primary-hover',
  light: 'bg-surface text-primary hover:bg-primary-soft',
  outline: 'border border-edge bg-surface text-primary hover:bg-primary-soft',
  soft: 'border border-primary bg-primary-faint text-primary hover:bg-primary-soft',
} as const;

/** Props: where to go (`to` for app routes, `href` for anchors, `mailto:` and `tel:`), look, full width. */
export interface ButtonLinkProps {
  to?: string;
  href?: string;
  look?: keyof typeof LOOK;
  block?: boolean;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}

/** A router link or plain anchor styled as a 44 px button. */
export function ButtonLink({ to, href, look = 'primary', block, className, children, onClick }: ButtonLinkProps) {
  const cls = cx(BASE, LOOK[look], block && 'w-full', className);
  return to ? (
    <Link to={to} className={cls} onClick={onClick}>{children}</Link>
  ) : (
    <a href={href} className={cls} onClick={onClick}>{children}</a>
  );
}
