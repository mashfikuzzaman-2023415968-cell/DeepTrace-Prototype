// /app/threat/prevent, B5 and B6 (FR-13.5, FR-13.6, proposal 6.5): the rule-based plan from the legal engine, the
// legal routes, and report text ready to paste. With a shared phone the alerting steps wait, folded, at the end.
import { ArrowRight, Copy, ExternalLink, Phone, Scale, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { Accordion, Button, Card, date, num, SimulatedBadge, StatusBadge, TextArea } from '@/core/ui';
import { LeaveNow, LinkButton, Page } from '../components/bits';
import { telLabel } from '../lib/format';
import { platformName } from '../lib/data';
import { threatPlan, type LegalApi, type ThreatStep } from '../lib/plan';
import { threatAccounts } from '../lib/store';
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
  const closeBy = plan.later.length > 0;

  return (
    <Page title={t('prevent.title')} subtitle={t('prevent.subtitle')}>
      {closeBy && <LeaveNow />}
      <p className="rounded-input bg-primary-soft px-4 py-3 font-ui text-base text-primary">{t('prevent.noPromise')}</p>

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

          {closeBy && (
            <section data-testid="later" className="flex flex-col gap-2">
              <p role="note" className="flex items-start gap-3 rounded-input bg-[var(--warn-bg)] px-4 py-3 font-ui text-base text-accent-ink">
                <TriangleAlert aria-hidden size={22} className="mt-0.5 shrink-0" />
                {t('prevent.laterWarn')}
              </p>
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
      {a?.kind === 'tel' && (
        // tel: keeps ASCII digits; the label shows them in the reader's script.
        <LinkButton to={`tel:${a.number}`} variant="secondary" block className="sm:w-auto sm:self-start">
          <Phone aria-hidden size={18} />
          {t('call', { n: telLabel(a.number, lang) })}
        </LinkButton>
      )}
      {a?.kind === 'external' && (
        <LinkButton to={a.url} variant="secondary" block className="sm:w-auto sm:self-start">
          {t('prevent.open')}
          <ExternalLink aria-hidden size={16} />
        </LinkButton>
      )}
      {a?.kind === 'route' && (
        <LinkButton to={a.to} variant="secondary" block className="sm:w-auto sm:self-start">
          {t('prevent.go')}
          <ArrowRight aria-hidden size={18} />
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
  const seen = first?.items.map((e) => e.context.firstSeenAt ?? e.sealedAt).sort()[0];
  const money = !!data.ext.paid || !!data.ext.kinds?.some((k) => k !== 'share');
  const text = t('report.text', {
    account: first?.account ?? t('report.someone'),
    platform: first ? platformName(first.platform) : t('report.platform'),
    date: seen ? date(seen, lang) : t('report.recently'),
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
