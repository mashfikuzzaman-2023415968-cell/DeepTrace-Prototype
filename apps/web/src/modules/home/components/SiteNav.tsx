// Section 1, sticky nav (spec 7): wordmark, section links, language toggle, Start privately, a small Exit.
// Phone: the links and the CTA live in a bottom sheet. Desktop: one row that turns solid after 40 px of scroll.
import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { quickExit } from '@/core/shells/QuickExit';
import { Button, cx, LanguageToggle, Sheet } from '@/core/ui';
import { NAV_IDS } from '../content';
import { ButtonLink } from './ButtonLink';

/** The DeepTrace wordmark: a small seal mark and the name. `onNight` for the dark footer. */
export function Wordmark({ onNight }: { onNight?: boolean }) {
  const { t } = useTranslation('home');
  return (
    <a href="/#hero" aria-label={t('nav.home')} className={cx('inline-flex min-h-11 items-center gap-2 font-display text-xl font-bold', onNight ? 'text-surface' : 'text-ink')}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6">
        <circle cx="12" cy="12" r="10" fill="var(--primary)" />
        <path d="M8 12.5 L11 15.5 L16.5 9" fill="none" stroke="var(--surface)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {t('brand')}
    </a>
  );
}

/** The public site's top bar. */
export function SiteNav() {
  const { t } = useTranslation('home');
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      data-section="nav"
      className={cx('sticky top-0 z-40 bg-paper transition-shadow', solid && 'shadow-soft')}
    >
      <nav aria-label={t('nav.main')} className="mx-auto flex max-w-site items-center gap-2 px-4 py-1 md:px-6 lg:px-8">
        <Wordmark />
        <ul className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-input px-3 text-base text-ink hover:bg-primary-soft">
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle className="hidden sm:inline-flex" />
          <ButtonLink to="/app" className="hidden lg:inline-flex">{t('nav.start')}</ButtonLink>
          <Button variant="ink" onClick={quickExit} className="px-3 text-sm">{t('exit', { ns: 'core' })}</Button>
          <Button variant="secondary" aria-label={t('nav.menu')} onClick={() => setOpen(true)} className="px-0 lg:hidden">
            <Menu aria-hidden size={22} />
          </Button>
        </div>
      </nav>
      <Sheet open={open} onOpenChange={setOpen} title={t('brand')}>
        <ul className="flex flex-col">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-line text-lg text-ink">
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
        </ul>
        <LanguageToggle className="self-start sm:hidden" />
        <ButtonLink to="/app" block onClick={() => setOpen(false)}>{t('nav.start')}</ButtonLink>
      </Sheet>
    </header>
  );
}
