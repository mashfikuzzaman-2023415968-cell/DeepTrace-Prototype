import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

/** The DeepTrace wordmark: the logo mark and the name. */
export function Wordmark() {
  const { t } = useTranslation('home');
  return (
    <Link to="/" aria-label={t('nav.home')} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-xl font-bold text-navy">
      <img src="/icons/logo-mark.png" alt="" width={32} height={32} className="h-8 w-8" />
      {t('brand')}
    </Link>
  );
}
