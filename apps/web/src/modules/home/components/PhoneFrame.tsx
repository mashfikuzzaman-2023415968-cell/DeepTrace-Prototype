// A small phone mock-up. Until the real S1 screenshots arrive (Wednesday, swapped in P4) it shows a calm
// placeholder screen, so no fake UI pretends to be the app.
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';

/** A phone outline with a placeholder screen labelled "Screen preview". */
export function PhoneFrame({ className }: { className?: string }) {
  const { t } = useTranslation('home');
  return (
    <div className={cx('flex aspect-[9/16] w-24 shrink-0 flex-col gap-1.5 rounded-[18px] border-4 border-ink bg-surface p-2', className)}>
      <span className="mx-auto h-1 w-6 rounded-full bg-line" />
      <span className="h-2 w-3/4 rounded-full bg-primary-soft" />
      <span className="h-2 w-1/2 rounded-full bg-line" />
      <span className="mt-auto rounded-[6px] bg-primary px-1 py-1 text-center text-[9px] leading-tight text-surface">{t('how.preview')}</span>
    </div>
  );
}
