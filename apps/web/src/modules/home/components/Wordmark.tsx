import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { cx } from '@/core/ui';

/** The DeepTrace wordmark: the logo mark and the name. `onNight` for the dark footer. */
export function Wordmark({ onNight }: { onNight?: boolean }) {
  const { t } = useTranslation('home');
  return (
    <Link to="/" aria-label={t('nav.home')} className={cx('inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-xl font-bold', onNight ? 'text-surface' : 'text-navy')}>
      {/* On the dark footer the mark sits on a light disc so its navy stays visible. */}
      <img src="/icons/logo-mark.png" alt="" width={32} height={32} className={cx('h-8 w-8', onNight && 'rounded-full bg-surface p-0.5')} />
      {t('brand')}
    </Link>
  );
}
