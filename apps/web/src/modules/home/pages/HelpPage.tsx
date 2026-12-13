// `/help`: help now (proposal Appendix C, 6.5 B5). 999 first, then the helplines [12], the first-hour steps,
// and a way into the private app. Numbers are tap-to-call with ASCII digits in the href.
import { ArrowLeft, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { ButtonLink } from '../components/ButtonLink';
import { SiteFooter } from '../components/SiteFooter';
import { SiteNav } from '../components/SiteNav';
import { HelplineList } from '../components/HelplineList';
import { LawMateDock } from '../components/LawMateDock';
import { LawMateProvider } from '../components/LawMateContext';
import { BANGLADESH_BANK } from '../content';
import { digits } from '../digits';

const FIRST_HOUR = ['f1', 'f2', 'f3', 'f4', 'f5'] as const;

/** The help page: one column at every width. */
export default function HelpPage() {
  const { t, ready } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  if (!ready) return null;
  return (
    <LawMateProvider>
    <div className="min-h-svh overflow-x-clip bg-paper">
      <SiteNav />
      <main className="mx-auto flex max-w-app flex-col gap-6 px-4 py-8 md:px-6">
        <ButtonLink to="/" look="outline" className="self-start">
          <ArrowLeft aria-hidden size={18} />
          {t('help.back')}
        </ButtonLink>
        <h1 className="font-display text-[30px] font-bold text-ink md:text-[44px]">{t('help.title')}</h1>

        <section data-help="danger" className="flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5 shadow-soft">
          <p className="font-display text-2xl font-semibold text-ink">{t('help.danger')}</p>
          <ButtonLink href="tel:999" block>
            <Phone aria-hidden size={20} />
            {t('help.call', { number: digits('999', lang) })}
          </ButtonLink>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold text-ink">{t('footer.helplines')}</h2>
          <p className="text-base text-muted">{t('help.intro')}</p>
          <HelplineList cards extra={[{ key: 'help.bb', tel: BANGLADESH_BANK }]} />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold text-ink">{t('help.firstHour')}</h2>
          <ol className="flex flex-col gap-3">
            {FIRST_HOUR.map((f, i) => (
              <li key={f} className="flex gap-3 rounded-card bg-surface p-4">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary">
                  {num(i + 1, lang)}
                </span>
                <span className="text-base text-ink">{t(`help.${f}`, { number: digits(BANGLADESH_BANK, lang) })}</span>
              </li>
            ))}
          </ol>
        </section>

        <ButtonLink to="/app" block>{t('help.start')}</ButtonLink>
      </main>
      <SiteFooter />
    </div>
    <LawMateDock />
    </LawMateProvider>
  );
}
