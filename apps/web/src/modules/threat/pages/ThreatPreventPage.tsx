// /app/threat/prevent, B5 and B6 (FR-13.5, FR-13.6, proposal 6.5): the rule-based plan from the legal engine, the
// legal routes, and report text ready to paste. With a shared phone the alerting steps wait, folded, at the end.
import { ArrowRight, Copy, ExternalLink, Scale } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { Accordion, Button, Card, date, num, SimulatedBadge, StatusBadge, TextArea } from '@/core/ui';
import { CallButton, LeaveNow, LinkButton, Note, Page } from '../components/bits';
import { platformName } from '../lib/data';
import { threatPlan, type LegalApi, type ThreatStep } from '../lib/plan';
import { threatAccounts, wantsMoney } from '../lib/store';
import { useThreat, type ThreatData } from '../lib/useThreat';

type LegalWithCards = LegalApi & { legalCardTitle: (id: string, lang: 'bn' | 'en') => string };

/** `/app/threat/prevent`. */
export default function ThreatPreventPage() {
  const { t } = useTranslation('threat');
  const lang = useUi((s) => s.lang);
  const under18 = useUi((s) => s.under18);
  const danger = useUi((s) => s.danger);
  const { data } = useThreat();
  if (!data) return null;

  const legal = getModuleApi<LegalWithCards>('legal');
  const plan = threatPlan({ triage: data.triage, ext: data.ext, under18, danger }, legal);

  return (
    <Page title={t('prevent.title')} subtitle={t('prevent.subtitle')}>
      {plan.closeBy && <LeaveNow />}
      <Note>{t('prevent.noPromise')}</Note>

      {plan.fallback ? (
        // Fail closed: the rules could not run, so the survivor gets the helplines, never a blank screen.
        <Card className="flex flex-col gap-3 p-4">
          <p className="font-ui text-base text-ink">{t('prevent.fallback')}</p>
          <LinkButton to="/app/services" block className="sm:w-auto sm:self-start">{t('prevent.helplines')}</LinkButton>
        </Card>
      ) : (
        <>
          <section aria-labelledby="threat-now" className="flex flex-col gap-3">
            <h2 id="threat-now" className="font-display text-xl font-semibold text-ink">{t('prevent.now')}</h2>
            <ol className="flex flex-col gap-3">
              {plan.now.map((s, i) => (
                <li key={s.id}>
                  <StepCard step={s} n={i + 1} />
                </li>
              ))}
            </ol>
          </section>

          {plan.later.length > 0 && (
            <section data-testid="later" className="flex flex-col gap-2">
              <Note tone="warn">{t('prevent.laterWarn')}</Note>
              <Accordion
                items={[{
                  value: 'later',
                  title: t('prevent.later'),
                  body: (
                    <ul className="flex flex-col gap-3">
                      {plan.later.map((s, i) => (
                        <li key={s.id}>
                          <StepCard step={s} n={plan.now.length + i + 1} />
                        </li>
                      ))}
                    </ul>
                  ),
                }]}
              />
            </section>
          )}

          {plan.support.length > 0 && (
            <section aria-labelledby="threat-legal" className="flex flex-col gap-3">
              <h2 id="threat-legal" className="font-display text-xl font-semibold text-ink">{t('prevent.legal')}</h2>
              <p className="flex items-start gap-3 font-ui text-base text-ink">
                <Scale aria-hidden size={20} className="mt-1 shrink-0 text-primary" />
                {t('prevent.legalBody')}
              </p>
              <div className="flex flex-col items-start gap-1">
                {plan.legalCardIds.map((id) => (
                  <LinkButton key={id} to={`/app/law/${id}`} variant="ghost" className="-ml-2 justify-start px-2 text-left">
                    {legal?.legalCardTitle(id, lang) ?? id}
                  </LinkButton>
                ))}
              </div>
              {plan.support.map((s) => (
                <StepCard key={s.id} step={s} />
              ))}
            </section>
          )}

          {!under18 && <ReportText data={data} />}
        </>
      )}
    </Page>
  );
}

/** One step: number, title, one line, and its action (a screen in the app, a call or an outside site). */
function StepCard({ step, n }: { step: ThreatStep; n?: number }) {
  const { t } = useTranslation('threat');
  const lang = useUi((s) => s.lang);
  const a = step.action;
  return (
    <Card data-testid={`tstep-${step.id}`} className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex items-start gap-3">
        {n !== undefined && (
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-surface">
            {num(n, lang)}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{t(`step.${step.id}.title`)}</h3>
          <p className="font-ui text-base text-ink">{t(`step.${step.id}.body`)}</p>
        </div>
      </div>
      {a?.kind === 'tel' && <CallButton number={a.number} />}
      {a && a.kind !== 'tel' && (
        // A screen in the app ("Go") or an outside site ("Open the site", new tab).
        <LinkButton to={a.kind === 'route' ? a.to : a.url} variant="secondary" block className="sm:w-auto sm:self-start">
          {a.kind === 'route' ? t('prevent.go') : t('prevent.open')}
          {a.kind === 'route' ? <ArrowRight aria-hidden size={18} /> : <ExternalLink aria-hidden size={16} />}
        </LinkButton>
      )}
    </Card>
  );
}

/** B6/B7: platform-report text filled from the first sealed threat. Its status is simulated, and says so. */
function ReportText({ data }: { data: ThreatData }) {
  const { t } = useTranslation('threat');
  const lang = useUi((s) => s.lang);
  const [copied, setCopied] = useState(false);
  const first = threatAccounts(data.evidence)[0];
  const money = wantsMoney(data.ext);
  const text = t('report.text', {
    account: first?.account ?? t('report.someone'),
    platform: first ? platformName(first.platform) : t('report.platform'),
    date: first ? date(first.firstSeen, lang) : t('report.recently'),
    money: money ? t('report.money') : '',
    interpolation: { escapeValue: false },
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false); // no clipboard permission: the text stays selectable in the box
    }
  };
  return (
    <section aria-labelledby="threat-report" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="threat-report" className="font-display text-xl font-semibold text-ink">{t('report.title')}</h2>
        <StatusBadge tone="info">{t('report.prepared')}</StatusBadge>
        <SimulatedBadge />
      </div>
      <p className="font-ui text-base text-muted">{t('report.body')}</p>
      <TextArea readOnly value={text} rows={6} aria-labelledby="threat-report" data-testid="report-text" />
      <Button variant="secondary" className="sm:self-start" onClick={() => void copy()}>
        <Copy aria-hidden size={18} />
        {copied ? t('report.copied') : t('report.copy')}
      </Button>
    </section>
  );
}
