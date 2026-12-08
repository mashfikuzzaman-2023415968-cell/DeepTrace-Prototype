// Small building blocks shared by the legal pages: module-level variants of the core/ui primitives.
import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { cx, StatusBadge } from '@/core/ui';
import { isStale } from '../lib/data';

/** The page column used by every legal screen: the 720 px app column, room under it for the sticky bar. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cx('mx-auto flex w-full max-w-app flex-col gap-4 px-4 pb-10 pt-2 md:px-6', className)}>{children}</main>;
}

/** "Needs re-checking" (NFR-9): shown only when the fact is more than 90 days old. Words, not colour alone. */
export function StaleChip({ lastVerified }: { lastVerified: string }) {
  const { t } = useTranslation('legal');
  if (!isStale(lastVerified)) return null;
  return (
    <StatusBadge tone="warn" icon={<AlertCircle aria-hidden size={14} />}>
      {t('stale')}
    </StatusBadge>
  );
}

// The same look as core/ui Button, for real links (tel:, mailto:, outside sites and in-app routes): a link must be <a>.
const BASE =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-normal rounded-input px-5 py-2 text-center font-ui text-base font-semibold leading-snug transition-colors';
const LOOK = {
  primary: 'bg-primary text-surface hover:bg-primary-hover',
  secondary: 'border border-edge bg-surface text-primary hover:bg-primary-soft',
  ghost: 'bg-transparent text-primary underline-offset-4 hover:underline',
};

/** A link that looks like a button. `to` starting with "/" stays in the app; anything else is a plain href. */
export function LinkButton(props: { to: string; children: ReactNode; variant?: keyof typeof LOOK; block?: boolean; className?: string }) {
  const { to, children, variant = 'primary', block, className } = props;
  const cls = cx(BASE, LOOK[variant], block && 'w-full', className);
  if (to.startsWith('/')) return <Link to={to} className={cls}>{children}</Link>;
  // Outside sites open in a new tab without telling the site where the person came from.
  const external = to.startsWith('http');
  return (
    <a href={to} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

/** The calm "Legal information, not legal advice" line (FR-6.1). */
export function Disclaimer() {
  const { t } = useTranslation('legal');
  return <p className="rounded-input bg-primary-soft px-4 py-3 font-ui text-sm text-primary">{t('law.disclaimer')}</p>;
}
