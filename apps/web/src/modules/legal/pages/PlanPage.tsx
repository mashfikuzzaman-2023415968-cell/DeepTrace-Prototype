// /app/plan (S7, FR-6.2, FR-6.3): the survivor's 2 to 5 next steps, why they are there, and the R10 guarantee.
import { Check, Scale } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Plan, PlanStep } from '@/core/contracts';
import { bus } from '@/core/events';
import { caseStore } from '@/core/store';
import { Button, Card, num, PageHeader, Sheet, StatusBadge } from '@/core/ui';
import { LinkButton, Page } from '../components/bits';
import { useLang } from '../lib/lang';
import { legalCardTitle, RULES } from '../lib/data';
import { refreshPlan, setStepDone } from '../lib/plan';
import { route } from '../lib/route';
import { LayeredPages } from '@/core/graphics';

type Shown = Pick<Plan, 'firedRules' | 'steps' | 'more' | 'legalCardIds' | 'rulesVersion'>;

/** The plan of the active case. With no case or a locked vault it falls back to the starting plan (fail closed: helplines). */
async function loadPlan(): Promise<Shown> {
  try {
    const saved = (await caseStore.getPlan()) ?? (await refreshPlan());
    if (saved) return saved;
  } catch {
    // no case yet: show the starting plan below, never a blank screen
  }
  return { ...route(null), rulesVersion: RULES.version };
}

/** `/app/plan`. */
export default function PlanPage() {
  const { t } = useTranslation(['legal', 'core']);
  const lang = useLang();
  const [plan, setPlan] = useState<Shown | null>(null);
  const [why, setWhy] = useState(false);
  const [notReady, setNotReady] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () => void loadPlan().then((p) => live && setPlan(p));
    load();
    const off = bus.on('plan:updated', load); // a new answer, new evidence or a "done" mark redraws the plan
    return () => {
      live = false;
      off();
    };
  }, []);

  if (!plan) {
    return (
      <Page>
        <p role="status" className="font-ui text-base text-muted">{t('plan.loading')}</p>
      </Page>
    );
  }

  const noMediation = plan.firedRules.includes('R10');
  return (
    <Page>
      <PageHeader title={t('plan.title')} subtitle={t('plan.count', { count: plan.steps.length, n: num(plan.steps.length, lang) })} art={<LayeredPages className="h-full w-full" />} />

      {noMediation && (
        // R10, said calmly (green, never red): image abuse is never sent to pre-case mediation.
        <div role="note" data-testid="r10-banner" className="flex items-start gap-3 rounded-card border border-primary bg-primary-soft px-4 py-3">
          <Scale aria-hidden size={22} className="mt-0.5 shrink-0 text-primary" />
          <div className="flex flex-col items-start gap-1 font-ui text-base text-primary">
            <p>{t('plan.mediation')}</p>
            <LinkButton to="/app/law/no-mediation" variant="ghost" className="-ml-2 px-2 underline">
              {t('plan.mediationLink')}
            </LinkButton>
          </div>
        </div>
      )}

      <ol className="flex flex-col gap-3">
        {plan.steps.map((s) => (
          <li key={s.id}>
            <StepCard step={s} />
          </li>
        ))}
      </ol>

      {plan.more.length > 0 && (
        <section aria-labelledby="plan-more" className="flex flex-col gap-2">
          <h2 id="plan-more" className="font-display text-xl font-semibold text-ink">{t('plan.more')}</h2>
          <ul className="flex flex-col gap-2">
            {plan.more.map((s) => (
              <li key={s.id}>
                <StepCard step={s} compact />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" onClick={() => setWhy(true)}>{t('plan.why')}</Button>
        <Button variant="ghost" onClick={() => setNotReady(true)}>{t('plan.notReady')}</Button>
      </div>

      <nav aria-label={t('plan.links')} className="flex flex-wrap gap-2 border-t border-line pt-4">
        <LinkButton to="/app/law" variant="ghost">{t('law.title')}</LinkButton>
        <LinkButton to="/app/services" variant="ghost">{t('services.title')}</LinkButton>
        <LinkButton to="/app/family-card" variant="ghost">{t('family.title')}</LinkButton>
      </nav>

      <Sheet open={why} onOpenChange={setWhy} title={t('why.title')}>
        <WhyBody plan={plan} />
      </Sheet>

      <Sheet
        open={notReady}
        onOpenChange={setNotReady}
        title={t('notReady.title')}
        description={t('notReady.body')}
        footer={
          <>
            <LinkButton to="/app/seal" block>{t('notReady.seal')}</LinkButton>
            <LinkButton to="tel:109" variant="secondary" block>{t('notReady.call')}</LinkButton>
          </>
        }
      />
    </Page>
  );
}

/** One numbered step: who, what, when, and either "Do it for me" or the person's own action plus "I will do it". */
function StepCard({ step, compact }: { step: PlanStep; compact?: boolean }) {
  const { t } = useTranslation(['legal', 'core']);
  const lang = useLang();
  const a = step.action;
  const href = a.kind === 'route' ? a.to : a.kind === 'tel' ? `tel:${a.number}` : a.url; // tel: keeps ASCII digits
  const label =
    a.kind === 'route'
      ? t('plan.doIt')
      : a.kind === 'tel'
        ? t('plan.call', { n: num(Number(a.number), lang, { useGrouping: false }) })
        : t('plan.open');

  return (
    <Card data-testid={`step-${step.id}`} className={compact ? 'p-4' : 'p-4 md:p-5'}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-surface">
          {num(step.order, lang)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{t(step.titleKey)}</h3>
          <p className="font-ui text-sm text-muted">
            {t(step.who)} · {t(step.when)}
          </p>
          {!compact && <p className="font-ui text-base text-ink">{t(`step.${step.id}.what`)}</p>}
          {step.done && (
            <StatusBadge tone="success" icon={<Check aria-hidden size={14} />} className="self-start">
              {t('plan.done')}
            </StatusBadge>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <LinkButton to={href} variant={step.done ? 'secondary' : 'primary'} block className="sm:w-auto">
          {label}
        </LinkButton>
        {step.mode === 'ill_do_it' && (
          <Button variant="ghost" onClick={() => void setStepDone(step.id, !step.done)}>
            {step.done ? t('plan.undo') : t('plan.illDoIt')}
          </Button>
        )}
      </div>
    </Card>
  );
}

/** The "Why am I seeing this?" content: fired rules with what they do, why, the source, and the rule-table version. */
function WhyBody({ plan }: { plan: Shown }) {
  const { t } = useTranslation('legal');
  const lang = useLang();
  const fired = RULES.rules.filter((r) => plan.firedRules.includes(r.id));
  return (
    <div className="flex flex-col gap-4 pb-4 font-ui text-base text-ink">
      {fired.length === 0 ? (
        <p>{t('why.empty')}</p>
      ) : (
        <>
          <p className="text-muted">{t('why.intro')}</p>
          <ul className="flex flex-col gap-3">
            {fired.map((r) => (
              <li key={r.id} className="rounded-input border border-line p-3">
                <p className="font-semibold">
                  {r.id} · {r.then[lang]}
                </p>
                <p className="text-sm text-muted">
                  {r.why[lang]} {r.ref}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      {plan.legalCardIds.length > 0 && (
        <section className="flex flex-col items-start gap-1">
          <h3 className="font-semibold">{t('why.cards')}</h3>
          {plan.legalCardIds.map((id) => (
            <LinkButton key={id} to={`/app/law/${id}`} variant="ghost" className="-ml-2 px-2 text-left">
              {legalCardTitle(id, lang)}
            </LinkButton>
          ))}
        </section>
      )}
      <p className="text-sm text-muted">
        {t('why.version', { v: plan.rulesVersion })} · {t('why.signoff')}
      </p>
    </div>
  );
}
