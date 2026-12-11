// `/`: the Overview. What DeepTrace does and the way in, then one dominant visual (a fictional case timeline) with
// the real entry points beside it, then Dhaka and the sourced figures, then the promises.
import { ArrowRight, BookOpen, LifeBuoy, Lock, Presentation } from 'lucide-react';
import { useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Lang } from '@/core/contracts';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { countUp, useMotion } from '@/core/theme/motion';
import { ButtonLink } from '../components/ButtonLink';
import { CaseDemo } from '../components/CaseDemo';
import { Photo, PhotoCredit } from '../components/Photo';
import { Promises } from '../components/Promises';
import { SiteShell } from '../components/SiteShell';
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

/** The real ways in, beside the demo: a quiet list, so the demo stays the one bright thing. */
function EntryPoints() {
  const { t } = useTranslation('home');
  return (
    <nav aria-labelledby="entry-title" className="flex flex-col gap-2">
      <h2 id="entry-title" className="px-3 text-sm font-semibold text-muted">{t('ov.entry.title')}</h2>
      <ul className="flex flex-col gap-1">
        {ENTRIES.map(({ id, to, icon: Icon }) => (
          <li key={id}>
            <Link to={to} data-entry={id} className="group flex min-h-11 items-start gap-3 rounded-input px-3 py-2.5 transition-colors hover:bg-primary-faint">
              <Icon aria-hidden size={18} className="mt-0.5 shrink-0 text-muted group-hover:text-primary" />
              <span className="flex flex-1 flex-col">
                <span className="font-semibold text-ink">{t(`ov.entry.${id}.title`)}</span>
                <span className="text-sm text-muted">{t(`ov.entry.${id}.body`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One figure that counts up from 0 the first time it scrolls into view (1.2 s; instant with reduced motion).
 * Screen readers get the final value at once, never the moving one. */
function CountUp({ to, scale = 1, format }: { to: number; scale?: number; format: (v: number) => string }) {
  const { reduced } = useMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const steps = Math.round(to * scale); // countUp moves in whole steps: thousandths keep 48.5% moving smoothly
  const [n, setN] = useState(reduced ? steps : 0);
  useEffect(() => {
    if (seen) return countUp(steps, setN, reduced);
  }, [seen, steps, reduced]);
  return (
    <dt ref={ref} aria-label={format(to)} className="font-display text-[32px] font-semibold leading-none tabular-nums text-primary">
      <span aria-hidden="true">{format(n / scale)}</span>
    </dt>
  );
}

/** Dhaka at dusk beside the figures that explain why a route matters. Every figure keeps its [n]; 0 is our rule. */
function CityFeature() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const percent = (v: number) => pct(v, lang);
  const whole = (v: number) => num(Math.round(v), lang);
  const figures = [
    { id: 'report', to: FIGURES.report.value, scale: 1000, format: percent, text: t('num.report'), ref: FIGURES.report.ref },
    { id: 'helpline', to: FIGURES.helpline.value, scale: 1000, format: percent, text: t('num.helpline'), ref: FIGURES.helpline.ref },
    { id: 'tribunal', to: FIGURES.tribunal.value, format: whole, text: t('num.tribunal', { total: num(FIGURES.tribunal.total, lang) }), ref: FIGURES.tribunal.ref },
    { id: 'pcsw', to: FIGURES.pcsw.value, format: whole, text: t('num.pcsw'), ref: FIGURES.pcsw.ref },
    { id: 'zero', to: FIGURES.zero.value, format: whole, text: t('num.zero') },
  ];
  return (
    <section data-section="city" aria-labelledby="city-title" className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="flex flex-col gap-4">
        <div className="relative aspect-[4/3] overflow-hidden rounded-hero bg-primary-soft">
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
              <CountUp to={f.to} scale={f.scale} format={f.format} />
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
      <div className="mx-auto flex w-full max-w-site flex-col gap-8 px-4 py-6 md:px-6 md:py-8 lg:px-10">
        <div data-section="hero" className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-primary md:text-base">{t('ov.kicker')}</p>
          <h1 id="page-title" className="font-display text-[34px] font-bold leading-[1.08] text-ink md:text-[44px] xl:text-[48px]">{t('hero.title')}</h1>
          <p className="max-w-read text-lg text-muted">
            {t('hero.sub')} <span className="font-display font-semibold text-primary">{t('hero.decision')}</span>
          </p>
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <ButtonLink to="/app" className="px-6">{t('nav.start')}</ButtonLink>
            <ButtonLink to="/how-it-works" look="outline">{t('nav.workflow')}<ArrowRight aria-hidden size={18} /></ButtonLink>
            <ul aria-label={t('hero.trust.label')} className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted sm:pl-3">
              {TRUST.map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {t(`hero.trust.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem] xl:grid-cols-[minmax(0,1fr)_17rem]">
          <CaseDemo />
          <div className="lg:sticky lg:top-20 lg:self-start">
            <EntryPoints />
          </div>
        </div>

        <div className="flex flex-col gap-16 pt-8">
          <CityFeature />
          <Promises />
        </div>
      </div>
    </SiteShell>
  );
}
