// PageHeader: optional Back, the screen title, an optional line under it. Full width: QuickExit lives in the shell's top bar.
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Props: the title, an optional subtitle and an optional back handler (no handler, no Back button). */
export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
}

/** Top of a screen. The title is the page's only h1. */
export function PageHeader({ title, subtitle, onBack }: PageHeaderProps) {
  const { t } = useTranslation('core');
  return (
    <header className="pt-safe flex flex-col gap-2 pb-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-input px-2 font-ui text-base text-primary"
        >
          <ArrowLeft aria-hidden size={20} />
          {t('back')}
        </button>
      )}
      <h1 className="font-display text-[30px] font-semibold leading-tight text-ink md:text-[44px]">{title}</h1>
      {subtitle && <p className="font-ui text-base text-muted">{subtitle}</p>}
    </header>
  );
}
