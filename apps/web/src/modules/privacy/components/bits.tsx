// Small building blocks of the privacy screen: module-level variants of the core/ui primitives.
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PageHeader } from '@/core/ui';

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

/** One layer of the consent screen: an icon, a heading, and what it holds. */
export function Layer({ icon, title, children, testId }: { icon: ReactNode; title: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <Card data-testid={testId} className="flex flex-col gap-3 p-4 md:p-5">
      <h2 className="flex items-center gap-3 font-display text-xl font-semibold leading-snug text-ink">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>
        {title}
      </h2>
      {children}
    </Card>
  );
}
