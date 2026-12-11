// `/`: the Overview. What DeepTrace does and the way in, then one dominant visual (a fictional case timeline) with
// the real entry points beside it, then Dhaka and the sourced figures, then the promises.
import { ArrowRight, BookOpen, LifeBuoy, Lock, Presentation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Lang } from '@/core/contracts';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { ButtonLink } from '../components/ButtonLink';
import { CasePreview } from '../components/CasePreview';
import { PAGE } from '../components/layout';
import { Photo, PhotoCredit } from '../components/Photo';
import { Promises } from '../components/Promises';
import { PageIntro, SiteShell } from '../components/SiteShell';
import { Source } from '../components/Source';
import { FIGURES } from '../content';

const TRUST = ['noName', 'noInstall', 'free', 'bangla'] as const;
const CITY = 'dhaka-lake-dusk.webp';
const ENTRIES = [
  { id: 'start', to: '/app', icon: Lock },
  { id: 'law', to: '/law', icon: BookOpen },
  { id: 'help', to: '/help', icon: LifeBuoy },
  { id: 'demo', to: '/demo', icon: Presentation },
] as const;

const pct = (v: number, lang: Lang) => num(v, lang, { style: 'percent', maximumFractionDigits: 1 });

/** The real ways in, beside the preview. */
function EntryPoints() {
  const { t } = useTranslation('home');
  return (
    <nav aria-labelledby="entry-title" className="flex flex-col gap-3">
      <h2 id="entry-title" className="text-base font-semibold text-muted">{t('ov.entry.title')}</h2>
      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {ENTRIES.map(({ id, to, icon: Icon }) => (
          <li key={id}>
            <Link to={to} data-entry={id} className="group flex min-h-16 items-start gap-3 px-4 py-4 transition-colors hover:bg-primary-soft">
              <Icon aria-hidden size={20} className="mt-0.5 shrink-0 text-primary" />
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="font-semibold text-ink">{t(`ov.entry.${id}.title`)}</span>
                <span className="text-sm text-muted">{t(`ov.entry.${id}.body`)}</span>
              </span>
              <ArrowRight aria-hidden size={18} className="mt-0.5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Dhaka at dusk beside the figures that explain why a route matters. Every figure keeps its [n]; 0 is our rule. */
function CityFeature() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const figures = [
    { id: 'report', value: pct(FIGURES.report.value, lang), text: t('num.report'), ref: FIGURES.report.ref },
    { id: 'helpline', value: pct(FIGURES.helpline.value, lang), text: t('num.helpline'), ref: FIGURES.helpline.ref },
    { id: 'tribunal', value: num(FIGURES.tribunal.value, lang), text: t('num.tribunal', { total: num(FIGURES.tribunal.total, lang) }), ref: FIGURES.tribunal.ref },
    { id: 'pcsw', value: num(FIGURES.pcsw.value, lang), text: t('num.pcsw'), ref: FIGURES.pcsw.ref },
    { id: 'zero', value: num(FIGURES.zero.value, lang), text: t('num.zero') },
  ];
  return (
    <section data-section="city" aria-labelledby="city-title" className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="flex flex-col gap-4">
        <div className="relative aspect-[4/3] overflow-hidden rounded-hero bg-night">
          <Photo file={CITY} />
          <PhotoCredit file={CITY} className="absolute bottom-3 right-3 rounded-full bg-night px-3 py-1 text-surface opacity-90" />
        </div>
        <h2 id="city-title" className="font-display text-[24px] font-semibold leading-tight text-ink md:text-[32px]">{t('ov.city.title')}</h2>
        <p className="max-w-read text-base text-muted md:text-lg">{t('ov.city.body')}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold text-muted">{t('num.title')}</h3>
        <dl className="flex flex-col divide-y divide-line border-y border-line">
          {figures.map((f) => (
            <div key={f.id} data-figure={f.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[8.5rem_1fr]">
              <dt className="font-display text-[32px] font-semibold leading-none text-navy">{f.value}</dt>
              <dd className="flex flex-col gap-1">
                <span className="text-base text-ink">{f.text}</span>
                {f.ref ? <Source n={f.ref} /> : <span className="text-sm text-muted">{t('num.designRule')}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** The Overview. Waits for the `home` strings so no raw keys flash on first load. */
export default function IndexPage() {
  const { t, ready } = useTranslation('home');
  if (!ready) return null;
  return (
    <SiteShell title={t('nav.overview')}>
      <div className={PAGE}>
        <div data-section="hero">
          <PageIntro kicker={t('ov.kicker')} title={t('hero.title')} intro={t('hero.sub')}>
            <p className="font-display text-2xl text-accent-ink">{t('hero.decision')}</p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <ButtonLink to="/app">{t('nav.start')}</ButtonLink>
              <ButtonLink to="/how-it-works" look="outline">{t('nav.workflow')}<ArrowRight aria-hidden size={18} /></ButtonLink>
            </div>
            <ul aria-label={t('hero.trust.label')} className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm text-muted">
              {TRUST.map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {t(`hero.trust.${k}`)}
                </li>
              ))}
            </ul>
          </PageIntro>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
          <CasePreview />
          <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            <EntryPoints />
          </div>
        </div>

        <CityFeature />
        <Promises />
      </div>
    </SiteShell>
  );
}
