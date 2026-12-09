// Small building blocks of the ladder screen: module-level variants of the core/ui primitives.
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cx, PageHeader } from '@/core/ui';

/** The screen: the 720 px app column and a header with Back. */
export function Page({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex w-full max-w-app flex-col gap-5 px-4 pb-12 pt-2 md:px-6">
      <PageHeader title={title} subtitle={subtitle} onBack={() => navigate(-1)} />
      {children}
    </main>
  );
}

// The same look as core/ui Button, for real links (tel: and in-app routes): a link must be <a>.
const BASE =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-normal rounded-input px-5 py-2 text-center font-ui text-base font-semibold leading-snug transition-colors';
const LOOK = {
  primary: 'bg-primary text-surface hover:bg-primary-hover',
  secondary: 'border border-edge bg-surface text-primary hover:bg-primary-soft',
};

/** A link that looks like a button. `to` starting with "/" stays in the app; anything else (tel:) is a plain href. */
export function LinkButton({ to, children, variant = 'secondary' }: { to: string; children: ReactNode; variant?: keyof typeof LOOK }) {
  const cls = cx(BASE, LOOK[variant], 'w-full sm:w-auto');
  return to.startsWith('/') ? <Link to={to} className={cls}>{children}</Link> : <a href={to} className={cls}>{children}</a>;
}
