// `/institutions`: how a consented hand-over works, what the recipient sees (a fictional preview, labelled), and the
// licence hypotheses. "Accepted for intake" happens in the recipient's own system: the page says DeepTrace does not
// record it, rather than implying an integration that does not exist.
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx, num, SimulatedBadge, StatusBadge } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { ButtonLink } from '../components/ButtonLink';
import { InstitutionOffer } from '../components/InstitutionOffer';
import { PAGE } from '../components/layout';
import { PageIntro, SiteShell } from '../components/SiteShell';

const FLOW = [
  { id: 'f1', tracked: true }, { id: 'f2', tracked: true }, { id: 'f3', tracked: true, simulated: true }, { id: 'f4', tracked: false },
] as const;

/** A fictional summary, laid out like the partner view: words and fingerprints only. */
function RecipientPreview() {
  const { t } = useTranslation('home');
  const row = 'flex flex-col gap-0.5 border-t border-line py-3';
  return (
    <figure data-preview="recipient" className="flex flex-col gap-1 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6">
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <StatusBadge tone="info">{t('page.inst.fictional')}</StatusBadge>
        <SimulatedBadge />
      </div>
      <p className="font-display text-xl font-semibold text-ink">{t('page.inst.code')}</p>
      <div className={row}>
        <p className="text-sm font-semibold text-muted">{t('page.inst.situations')}</p>
        <p className="text-base text-ink">{t('page.inst.sit1')} · {t('page.inst.sit2')}</p>
      </div>
      <div className={row}>
        <p className="text-sm font-semibold text-muted">{t('page.inst.items')}</p>
        <p className="break-all font-mono text-sm text-ink">{t('page.inst.hashes')}</p>
        <p className="text-sm text-muted">{t('page.inst.sealed')}</p>
      </div>
      <div className={row}>
        <p className="text-sm font-semibold text-muted">{t('page.inst.acc')}</p>
        <p className="text-base text-ink">{t('page.inst.accRow')}</p>
      </div>
      <div className={row}>
        <p className="text-sm font-semibold text-muted">{t('page.inst.steps')}</p>
        <p className="text-base text-ink">{t('page.inst.stepsRow')}</p>
      </div>
      <figcaption className="mt-2 flex gap-2 rounded-input bg-primary-soft p-3 text-base text-primary">
        <ShieldCheck aria-hidden size={20} className="mt-0.5 shrink-0" />
        {t('page.inst.noImages')}
      </figcaption>
    </figure>
  );
}

/** The Institutions page. */
export default function InstitutionsPage() {
  const { t, ready } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  if (!ready) return null;
  return (
    <SiteShell title={t('page.inst.title')}>
      <div className={PAGE}>
        <PageIntro title={t('page.inst.title')} intro={t('page.inst.intro')} />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
          <section aria-labelledby="flow-title" className="flex flex-col gap-5">
            <h2 id="flow-title" className="font-display text-[24px] font-semibold text-ink md:text-[32px]">{t('page.inst.flow')}</h2>
            <ol className="flex flex-col">
              {FLOW.map((f, i) => (
                <li key={f.id} data-flow={f.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
                  <span aria-hidden="true" className="relative flex justify-center">
                    {i < FLOW.length - 1 && <span className="absolute bottom-0 top-10 w-px bg-line" />}
                    <span className={cx(
                      'relative flex h-9 w-9 items-center justify-center rounded-full font-semibold',
                      f.tracked ? 'border border-primary bg-primary-soft text-primary' : 'border-2 border-dashed border-edge bg-surface text-muted',
                    )}>
                      {num(i + 1, lang)}
                    </span>
                  </span>
                  <div className="flex flex-col gap-1.5 pb-8 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[19px] font-semibold text-ink md:text-[22px]">{t(`page.inst.${f.id}.title`)}</h3>
                      <StatusBadge tone={f.tracked ? 'success' : 'neutral'}>{t(f.tracked ? 'page.inst.tracked' : 'page.inst.notTracked')}</StatusBadge>
                      {'simulated' in f && <SimulatedBadge />}
                    </div>
                    <p className="max-w-read text-base text-muted">{t(`page.inst.${f.id}.body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="sees-title" className="flex flex-col gap-4 lg:sticky lg:top-24">
            <h2 id="sees-title" className="font-display text-[24px] font-semibold text-ink">{t('page.inst.sees')}</h2>
            <RecipientPreview />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <ButtonLink to="/partner" look="outline">{t('page.inst.workbench')}<ArrowRight aria-hidden size={18} /></ButtonLink>
              <span className="text-sm text-muted">{t('page.inst.workbenchNote')}</span>
            </div>
          </section>
        </div>

        <InstitutionOffer />
      </div>
    </SiteShell>
  );
}
