// /app/handover (FR-8.2 to 8.4; proposal 10.5): the consent screen. The person picks who receives the summary,
// reads in plain words what they will and will NOT receive, picks how long the link may open, and agrees. Nothing is
// pre-selected and nothing is sent before Send. Below the form: every hand-over sent, each with its live status.
import { Ban, Check } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Handover, PackSummary } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore, LockedError } from '@/core/store';
import { BottomActionBar, Button, Card, ChoiceChips, num, PageHeader, Skeleton, Toggle, type CardTone } from '@/core/ui';
import { HandoverCard } from '../components/HandoverCard';
import {
  EXPIRY_HOURS, readExt, RECIPIENTS, send, summaryFacts, summaryFor, type ExpiryHours, type Recipient,
} from '../lib/handover';
import { useChildStop } from '../lib/useChildStop';

/** One of the two consent lists: a title and its lines, each with the list's icon. */
function FactList({ title, lines, icon, testId, tone }: { title: string; lines: string[]; icon: ReactNode; testId: string; tone: CardTone }) {
  return (
    <Card tone={tone} className="flex flex-col gap-3" data-testid={testId}>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <ul className="flex flex-col gap-2">
        {lines.map((l) => <li key={l} className="flex items-start gap-2 font-ui text-base text-ink">{icon}{l}</li>)}
      </ul>
    </Card>
  );
}

const COUNTED = ['fingerprints', 'links', 'accounts', 'rules', 'notes', 'posts'] as const;
const NOT_RECEIVED = ['pictures', 'pin', 'name', 'location', 'other'] as const;

/** "They will receive" (each line only when the summary holds it) and "They will NOT receive". */
function ConsentLists({ summary }: { summary: PackSummary }) {
  const { t } = useTranslation('partner');
  const lang = useUi((s) => s.lang);
  const f = summaryFacts(summary);
  const receive = [
    t('receive.code', { code: summary.caseCode }),
    ...(summary.situations.length ? [`${t('receive.situations')}: ${summary.situations.map((s) => t(`situation.${s}`)).join(', ')}`] : []),
    ...COUNTED.filter((k) => f[k]).map((k) => t(`receive.${k}`, { count: f[k], n: num(f[k], lang) })),
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FactList tone="sanctuary" title={t('receive.title')} lines={receive} testId="will-receive"
        icon={<Check size={18} aria-hidden className="mt-0.5 shrink-0 text-primary" />} />
      <FactList tone="surface" title={t('notReceive.title')} lines={NOT_RECEIVED.map((k) => t(`notReceive.${k}`))} testId="will-not-receive"
        icon={<Ban size={18} aria-hidden className="mt-0.5 shrink-0 text-danger" />} />
    </div>
  );
}

/** `/app/handover`. */
export default function HandoverPage() {
  useChildStop();
  const { t } = useTranslation('partner');
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const lang = useUi((s) => s.lang);
  const top = useRef<HTMLDivElement>(null);
  const [sent, setSent] = useState<{ list: Handover[]; withdrawn: Record<string, string> } | 'failed' | null>(null);
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  // Kept with the recipient it was built for, so a summary never shows (or is sent) under another recipient.
  const [built, setBuilt] = useState<{ for: Recipient; summary: PackSummary | 'failed' } | null>(null);
  const summary = recipient && built?.for === recipient ? built.summary : null;
  const [hours, setHours] = useState<ExpiryHours | null>(null);
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);

  const load = useCallback(() => {
    Promise.all([caseStore.listHandovers(), readExt()])
      .then(([list, ext]) => setSent({ list: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), withdrawn: ext.withdrawn }))
      .catch((e: unknown) => !(e instanceof LockedError) && setSent('failed'));
  }, []);
  useEffect(load, [load]);

  // The summary is built when a recipient is chosen, and exactly this summary is what Send sends.
  useEffect(() => {
    if (!recipient) return;
    let live = true;
    summaryFor(recipient)
      .then((s) => live && setBuilt({ for: recipient, summary: s }))
      .catch((e: unknown) => live && !(e instanceof LockedError) && setBuilt({ for: recipient, summary: 'failed' }));
    return () => { live = false; };
  }, [recipient]);

  const clearForm = () => { setRecipient(null); setBuilt(null); setHours(null); setConsent(false); };
  const reset = () => {
    clearForm();
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Everything Send needs, or null while something is missing (consent included).
  const sendable = recipient && hours && consent && summary && summary !== 'failed' && !sending ? { recipient, hours, summary } : null;
  const onSend = async () => {
    if (!sendable) return;
    setSending(true);
    const r = await send(sendable.recipient, sendable.summary, sendable.hours).catch(() => ({ ok: false as const, reason: 'offline' as const }));
    setSending(false);
    if (!r.ok) {
      if (r.reason !== 'child') toast(t(`error.${r.reason}`), 'error');
      return;
    }
    setSent((s) => (s && s !== 'failed' ? { ...s, list: [r.handover, ...s.list] } : s));
    clearForm();
  };

  const recipientLabel = recipient ? t(`recipient.${recipient}`) : '';
  return (
    <>
      <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
        <div ref={top}><PageHeader
          title={t('handover.title')}
          subtitle={t('handover.intro')}
          onBack={() => navigate('/app/home')}
        /></div>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold text-ink">{t('recipient.question')}</h2>
          <ChoiceChips
            label={t('recipient.question')}
            options={RECIPIENTS.map((r) => ({ value: r, label: t(`recipient.${r}`) }))}
            value={recipient}
            onChange={(r) => { setRecipient(r); setConsent(false); }}
            onSkip={() => navigate('/app/home')}
          />
          {recipient && (
            <p className="font-ui text-sm text-muted">{t(`recipientBody.${recipient}`)} · {t('fictional')}</p>
          )}
        </section>

        {recipient && (
          <>
            {summary === 'failed' ? (
              <p role="alert" className="font-ui text-base text-danger">{t('handover.noCase')}</p>
            ) : summary ? (
              <ConsentLists summary={summary} />
            ) : (
              <Skeleton className="h-40 w-full" />
            )}

            <h2 className="-mb-3 font-display text-lg font-semibold text-ink">{t('expiry.title')}</h2>
            <ChoiceChips
              label={t('expiry.title')}
              options={EXPIRY_HOURS.map((h) => ({ value: String(h) as `${ExpiryHours}`, label: t('expiry.h', { n: num(h, lang) }) }))}
              value={hours ? (String(hours) as `${ExpiryHours}`) : null}
              onChange={(v) => setHours(Number(v) as ExpiryHours)}
              onSkip={() => navigate('/app/home')}
            />

            <Toggle
              checked={consent}
              onCheckedChange={setConsent}
              label={t('consent.label', { recipient: recipientLabel })}
              description={t('consent.hint')}
            />
          </>
        )}

        {sent && sent !== 'failed' && sent.list.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="handovers-title">
            <h2 id="handovers-title" className="font-display text-xl font-semibold text-ink">{t('history.title')}</h2>
            {sent.list.map((h) => (
              <HandoverCard key={h.id} handover={h} withdrawn={!!sent.withdrawn[h.id]} onSendOther={reset} />
            ))}
          </section>
        )}
        {sent === 'failed' && <p role="alert" className="font-ui text-base text-danger">{t('handover.noCase')}</p>}
      </main>

      {recipient && (
        <BottomActionBar>
          <div className="mx-auto flex max-w-app flex-col gap-2 pb-3">
            <Button block disabled={!sendable} onClick={() => void onSend()}>{sending ? t('sending') : t('send')}</Button>
            <Button block variant="ghost" onClick={reset}>{t('notNow')}</Button>
          </div>
        </BottomActionBar>
      )}
    </>
  );
}
