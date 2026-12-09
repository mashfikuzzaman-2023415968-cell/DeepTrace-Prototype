// /app/ladder (FR-9.1, 9.2, 9.4; proposal 10.4, 10.1; demo beat 7): the four escalation steps with their check times,
// "Police refused?" (R7) to the s.40 route, simulated check-ins and partner reply, and the after-control question.
import { Check, Gavel, MessageSquareReply, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Case, CheckIn, LadderStep } from '@/core/contracts';
import { bus } from '@/core/events';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, ChoiceChips, cx, date, num, Sheet, SimulatedBadge, StatusBadge, type BadgeTone } from '@/core/ui';
import { LinkButton, Page } from '../components/bits';
import { offered, policeRefused, scheduleCheckIns, setStatus, simulateReply, STEPS, withDefaults } from '../lib/ladder';

type Score = '1' | '2' | '3' | '4' | '5';
const SCORES: Score[] = ['1', '2', '3', '4', '5'];
const TONE: Record<LadderStep['status'], BadgeTone> = {
  not_started: 'neutral', in_progress: 'info', done: 'success', skipped: 'neutral', escalated: 'warn',
};
// The statuses a person sets by hand; "escalated" comes only from "Police refused?" (and the seed).
const CHOOSABLE: LadderStep['status'][] = ['not_started', 'in_progress', 'done', 'skipped'];

interface Data { kase: Case | null; steps: LadderStep[]; checkIns: CheckIn[] }

/** Reads the case, the ladder and the check-ins; schedules the check-ins the first time (content-free, simulated). */
async function read(): Promise<Data> {
  const kase = await caseStore.getActiveCase().catch(() => null);
  if (!kase) return { kase: null, steps: withDefaults([]), checkIns: [] };
  const [saved, ins] = await Promise.all([caseStore.getLadder(), caseStore.listCheckIns()]);
  let checkIns = ins;
  if (!checkIns.length) {
    checkIns = scheduleCheckIns(kase);
    await caseStore.setCheckIns(checkIns);
  }
  return { kase, steps: withDefaults(saved), checkIns };
}

/** `/app/ladder`. */
export default function LadderPage() {
  const { t } = useTranslation(['ladder', 'core']);
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [editing, setEditing] = useState<LadderStep['id'] | null>(null);
  const [refusing, setRefusing] = useState(false);

  useEffect(() => {
    let live = true;
    // A store error still shows the ladder (unsaved defaults), never a blank screen.
    const fallback: Data = { kase: null, steps: withDefaults([]), checkIns: [] };
    const load = () => void read().catch(() => fallback).then((d) => live && setData(d));
    load();
    const off = bus.on('ladder:updated', load);
    return () => {
      live = false;
      off();
    };
  }, []);

  if (!data) return null;
  const { kase, steps } = data;
  const next = offered(steps);
  // Saved only when there is a case; without one the ladder is shown, never stored.
  const save = async (s: LadderStep[]) => {
    setData((d) => d && { ...d, steps: s }); // functional: a reload in between cannot be overwritten
    if (kase) await caseStore.setLadder(s);
  };
  const refuse = async () => {
    await save(policeRefused(steps));
    // R7 fires on the intake answer, so the plan offers the s.40 route too.
    if (kase?.triage && !kase.triage.policeRefused) await caseStore.updateTriage({ ...kase.triage, policeRefused: true });
    navigate('/app/authorisation');
  };

  return (
    <Page title={t('title')} subtitle={t('subtitle')}>
      <p className="rounded-input bg-primary-soft px-4 py-3 font-ui text-base text-primary">{t('design')}</p>

      <ol className="relative flex flex-col gap-4 before:absolute before:bottom-6 before:left-[1.625rem] before:top-6 before:w-0.5 before:bg-line">
        {steps.map((s, i) => (
          <li key={s.id} className="relative">
            <StepCard
              step={s}
              n={i + 1}
              isNext={s.id === next}
              onUpdate={() => setEditing(s.id)}
              onRefused={s.id === 'pcsw_complaint' && s.status !== 'escalated' ? () => setRefusing(true) : undefined}
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => void save(simulateReply(steps))}>
          <MessageSquareReply aria-hidden size={18} />
          {t('reply.simulate')}
        </Button>
        <SimulatedBadge />
      </div>

      <CheckIns checkIns={data.checkIns} />
      {kase && <Control kase={kase} onSaved={(c) => setData((d) => d && { ...d, kase: c })} />}

      <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title={t('updateTitle')}>
        {editing && (
          <div className="pb-4">
            <ChoiceChips<LadderStep['status']>
              label={t('statusLabel')}
              value={steps.find((s) => s.id === editing)?.status ?? null}
              onChange={(v) => {
                void save(setStatus(steps, editing, v));
                setEditing(null);
              }}
              onSkip={() => setEditing(null)}
              options={CHOOSABLE.map((v) => ({ value: v, label: t(`status.${v}`) }))}
            />
          </div>
        )}
      </Sheet>

      <Sheet
        open={refusing}
        onOpenChange={setRefusing}
        title={t('refused.title')}
        description={t('refused.body')}
        footer={
          <>
            <Button block onClick={() => void refuse()}>{t('refused.yes')}</Button>
            <Button block variant="ghost" onClick={() => setRefusing(false)}>{t('core:notNow')}</Button>
          </>
        }
      />
    </Page>
  );
}

/** One step: number, title, status in words, check time, the partner reply if any, and its actions. */
function StepCard({ step, n, isNext, onUpdate, onRefused }: {
  step: LadderStep; n: number; isNext: boolean; onUpdate: () => void; onRefused?: () => void;
}) {
  const { t } = useTranslation('ladder');
  const lang = useUi((s) => s.lang);
  const check = STEPS.find((s) => s.id === step.id)?.check;
  const done = step.status === 'done';
  // A check time only means something while the step is still open.
  const open = step.status === 'not_started' || step.status === 'in_progress';
  // Only step 4 offers legal aid; the number comes from the legal directory, never typed here.
  const legalAid = step.id === 's40_tribunal'
    ? getModuleApi<{ service: (id: string) => { number?: string } | undefined }>('legal')?.service('nlaso')?.number
    : undefined;
  return (
    <Card data-testid={`ladder-${step.id}`} className={cx('flex flex-col gap-3 p-4 md:p-5', isNext && 'ring-2 ring-primary')}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cx(
            'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold',
            done ? 'bg-primary text-surface' : 'border-2 border-primary bg-surface text-primary',
          )}
        >
          {done ? <Check size={18} /> : num(n, lang)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {isNext && <p className="font-ui text-sm font-semibold text-primary">{t('next')}</p>}
          <h2 className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{t(`step.${step.id}.title`)}</h2>
          <p className="font-ui text-base text-ink">{t(`step.${step.id}.body`)}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <StatusBadge tone={TONE[step.status]}>{t(`status.${step.status}`)}</StatusBadge>
            {open && (step.checkAt || check) && (
              <span className="font-ui text-sm text-muted">
                {step.checkAt ? t('checkBy', { d: date(step.checkAt, lang) }) : t(`check.${check}`)}
              </span>
            )}
          </div>
          {step.note === 'police_refused' && <p className="font-ui text-sm text-muted">{t('refusedNote')}</p>}
        </div>
      </div>

      {step.simulatedReply && (
        <div data-testid="partner-reply" className="flex flex-col gap-1 rounded-input border border-line bg-paper px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-ui text-sm font-semibold text-ink">{t('reply.title')}</span>
            <SimulatedBadge />
          </div>
          <p className="font-ui text-base text-ink">{t(step.simulatedReply)}</p>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {step.id === 's40_tribunal' && (
          <>
            <LinkButton to="/app/law/csa-40" variant={isNext ? 'primary' : 'secondary'}>
              <Gavel aria-hidden size={18} />
              {t('law')}
            </LinkButton>
            {legalAid && (
              // tel: keeps ASCII digits; the label shows every digit in the reader's script.
              <LinkButton to={`tel:${legalAid}`}>
                <Phone aria-hidden size={18} />
                {t('legalAid')} {num(Number(legalAid), lang, { useGrouping: false, minimumIntegerDigits: legalAid.length })}
              </LinkButton>
            )}
          </>
        )}
        <Button variant="ghost" onClick={onUpdate}>{t('update')}</Button>
        {onRefused && <Button variant="secondary" onClick={onRefused}>{t('refused.ask')}</Button>}
      </div>
    </Card>
  );
}

/** FR-9.2: the check-in schedule, content-free and simulated (no push notifications, nothing sent). */
function CheckIns({ checkIns }: { checkIns: CheckIn[] }) {
  const { t } = useTranslation('ladder');
  const lang = useUi((s) => s.lang);
  if (!checkIns.length) return null;
  return (
    <section aria-labelledby="checkins" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="checkins" className="font-display text-xl font-semibold text-ink">{t('checkins.title')}</h2>
        <SimulatedBadge />
      </div>
      <p className="font-ui text-base text-muted">{t('checkins.body')}</p>
      <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
        {checkIns.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 font-ui text-base">
            <span className="text-ink">{t(`checkins.${c.label}`)}</span>
            <span className="flex items-center gap-2 text-sm text-muted">
              {date(c.dueAt, lang)}
              <StatusBadge tone="neutral">{t('checkins.scheduled')}</StatusBadge>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** FR-9.4: how in control the person feels now, beside the start. Words and numbers only, never a judgement. */
function Control({ kase, onSaved }: { kase: Case; onSaved: (c: Case) => void }) {
  const { t } = useTranslation('ladder');
  const lang = useUi((s) => s.lang);
  const [skipped, setSkipped] = useState(false);
  const show = (v?: number) => (v ? num(v, lang) : t('control.skipped'));
  return (
    <section aria-labelledby="control" className="flex flex-col gap-2">
      <h2 id="control" className="font-display text-xl font-semibold leading-snug text-ink">{t('control.q')}</h2>
      <p className="font-ui text-sm text-muted">{t('control.hint')}</p>
      {!skipped && (
        <ChoiceChips<Score>
          label={t('control.q')}
          value={kase.controlAfter ? (String(kase.controlAfter) as Score) : null}
          onChange={async (v) => onSaved(await caseStore.updateCase({ controlAfter: Number(v) as Case['controlAfter'] }))}
          onSkip={() => setSkipped(true)}
          options={SCORES.map((v) => ({ value: v, label: num(Number(v), lang) }))}
        />
      )}
      <dl data-testid="control" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-ui text-base">
        <dt className="text-muted">{t('control.before')}</dt>
        <dd className="text-ink">{show(kase.controlBefore)}</dd>
        <dt className="text-muted">{t('control.now')}</dt>
        <dd className="text-ink">{show(kase.controlAfter)}</dd>
      </dl>
    </section>
  );
}
