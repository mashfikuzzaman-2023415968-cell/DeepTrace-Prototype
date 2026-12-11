// `/faq`: the questions grouped by topic, each group a keyboard-accessible accordion (core/ui, Radix), all closed.
import { useTranslation } from 'react-i18next';
import { Accordion } from '@/core/ui';
import { ButtonLink } from '../components/ButtonLink';
import { PAGE } from '../components/layout';
import { PageIntro, SiteShell } from '../components/SiteShell';
import { FAQ_GROUPS } from '../content';

/** The FAQ page: group headings on the left from 1024 px, answers on the right. */
export default function FaqPage() {
  const { t, ready } = useTranslation('home');
  if (!ready) return null;
  return (
    <SiteShell title={t('page.faq.title')}>
      <div className={PAGE}>
        <PageIntro title={t('page.faq.title')} intro={t('page.faq.intro')} />
        <div data-section="faq" className="flex flex-col gap-10">
          {FAQ_GROUPS.map((g) => (
            <section key={g.id} aria-labelledby={`faq-${g.id}`} className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
              <h2 id={`faq-${g.id}`} className="font-display text-[22px] font-semibold text-ink lg:pt-2">{t(`page.faq.g.${g.id}`)}</h2>
              <Accordion items={g.items.map((n) => ({ value: n, title: t(`faq.q${n}`), body: t(`faq.a${n}`) }))} />
            </section>
          ))}
        </div>
        <div className="flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:items-center">
          <p className="flex-1 text-lg text-ink">{t('page.faq.more')}</p>
          <ButtonLink to="/help" look="outline">{t('nav.help')}</ButtonLink>
          <ButtonLink to="/app">{t('nav.start')}</ButtonLink>
        </div>
      </div>
    </SiteShell>
  );
}
