// Section 1, sticky nav (spec 7): wordmark, section links, language toggle, Start privately, a small Exit.
// Phone: the links and the CTA live in a bottom sheet. Desktop: one row that turns solid after 40 px of scroll.
import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { quickExit } from '@/core/shells/QuickExit';
import { Button, cx, LanguageToggle, Sheet } from '@/core/ui';
import { NAV_IDS } from '../content';
import { ButtonLink } from './ButtonLink';

/** The DeepTrace wordmark: the logo mark and the name. `onNight` for the dark footer. */
export function Wordmark({ onNight }: { onNight?: boolean }) {
  const { t } = useTranslation('home');
  return (
    <a href="/#hero" aria-label={t('nav.home')} className={cx('inline-flex min-h-11 items-center gap-2 font-display text-xl font-bold', onNight ? 'text-surface' : 'text-ink')}>
      {/* The team's logo mark (shield and profile); on the dark footer it sits on a light disc so the navy stays visible. */}
      <img src="/icons/logo-mark.png" alt="" width={32} height={32} className={cx('h-8 w-8', onNight && 'rounded-full bg-surface p-0.5')} />
      {/* Under 360 px the mark alone: the name, Exit and the menu do not fit one row (Bangla Exit is wider). */}
      <span className="max-xs:sr-only">{t('brand')}</span>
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
      {/* Danger strip: the three emergency numbers, always one tap away (proposal 9.3). ASCII digits in tel: links. */}
      <div className="bg-primary text-surface">
        <p className="mx-auto flex max-w-site flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5 text-sm md:px-6 lg:px-8">
          <span className="font-semibold">{t('danger.label')}</span>
          <a href="tel:999" className="underline-offset-2 hover:underline">{t('danger.e999')}</a>
          <a href="tel:109" className="underline-offset-2 hover:underline">{t('danger.e109')}</a>
          <a href="tel:1098" className="underline-offset-2 hover:underline">{t('danger.e1098')}</a>
        </p>
      </div>
      <nav aria-label={t('nav.main')} className="mx-auto flex max-w-site items-center gap-2 px-4 py-1 md:px-6 lg:px-8">
        <Wordmark />
        <ul className="ml-6 hidden flex-1 items-center gap-0.5 xl:flex">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-input px-2.5 text-base text-ink hover:bg-primary-soft">
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LanguageToggle className="hidden md:inline-flex" />
          {/* The short label here: the full "Enter your private space" stays in the hero and the menu (the Bangla row did not fit). */}
          <ButtonLink to="/app" className="hidden whitespace-nowrap lg:inline-flex">{t('nav.startShort')}</ButtonLink>
          {/* Exit never wraps or shrinks: it is the safety button (it was squeezed to three lines in Bangla at 1440 px). */}
          <Button variant="ink" onClick={quickExit} className="shrink-0 whitespace-nowrap px-3 text-sm">{t('exit', { ns: 'core' })}</Button>
          <Button variant="secondary" aria-label={t('nav.menu')} onClick={() => setOpen(true)} className="px-0 xl:hidden">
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
        <LanguageToggle className="self-start md:hidden" />
        <ButtonLink to="/app" block onClick={() => setOpen(false)}>{t('nav.start')}</ButtonLink>
      </Sheet>
    </header>
  );
}
