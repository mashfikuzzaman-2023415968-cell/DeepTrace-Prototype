// Small building blocks shared by the threat pages: module-level variants of the core/ui primitives.
import { CircleHelp, LogOut, Phone, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { telLabel } from '../lib/format';
import { quickExit } from '@/core/shells/QuickExit';
import { useUi } from '@/core/state/ui';
import { BottomActionBar, Button, cx, PageHeader, StatusBadge } from '@/core/ui';

/** One threat screen: the 720 px app column, a header with Back, and the screen's one action in the sticky bar. */
export function Page({ title, subtitle, children, actions }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <main className={cx('mx-auto flex w-full max-w-app flex-col gap-5 px-4 pt-2 md:px-6', actions ? 'pb-48' : 'pb-10')}>
      <PageHeader title={title} subtitle={subtitle} onBack={() => navigate(-1)} />
      {children}
      {actions && <BottomActionBar>{actions}</BottomActionBar>}
    </main>
  );
}

// The same look as core/ui Button, for real links (tel:, outside sites and in-app routes): a link must be <a>.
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

/** QuickExit made large (B2): shown when the person lives with the survivor or uses her phone. Ink, never red. */
export function LeaveNow() {
  const { t } = useTranslation('threat');
  return (
    <Button variant="ink" block onClick={quickExit} data-testid="leave-now">
      <LogOut aria-hidden size={18} />
      {t('leave')}
    </Button>
  );
}

/** "To verify": every help link carries it until a person checks the link by hand (Appendix A item 28). */
export function ToVerify() {
  const { t } = useTranslation('threat');
  return (
    <StatusBadge tone="warn" icon={<CircleHelp aria-hidden size={14} />}>
      {t('toVerify')}
    </StatusBadge>
  );
}

/** A tap-to-call button. tel: keeps ASCII digits; the label shows every digit in the reader's script. */
export function CallButton({ number, variant = 'secondary' }: { number: string; variant?: keyof typeof LOOK }) {
  const { t } = useTranslation('threat');
  const lang = useUi((s) => s.lang);
  return (
    <LinkButton to={`tel:${number}`} variant={variant} block className="sm:w-auto sm:self-start">
      <Phone aria-hidden size={18} />
      {t('call', { n: telLabel(number, lang) })}
    </LinkButton>
  );
}

/** A calm note: `info` (green) for reassurance, `warn` (amber, with an icon) for "this could alert them". */
export function Note({ tone = 'info', icon, children }: { tone?: 'info' | 'warn'; icon?: ReactNode; children: ReactNode }) {
  const warn = tone === 'warn';
  return (
    <p
      role="note"
      className={cx(
        'flex items-start gap-3 rounded-input px-4 py-3 font-ui text-base',
        warn ? 'bg-[var(--warn-bg)] text-accent-ink' : 'bg-primary-soft text-primary',
      )}
    >
      {icon ?? (warn && <TriangleAlert aria-hidden size={22} className="mt-0.5 shrink-0" />)}
      <span>{children}</span>
    </p>
  );
}
