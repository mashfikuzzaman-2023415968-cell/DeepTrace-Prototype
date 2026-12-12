// /partner/h/:token (FR-8.4, 10.2; proposal 10.6): one hand-over opened by its link. The summary only, never a
// picture: fingerprints, links, labelled accounts and the steps that apply. The partner acknowledges with a first
// name or role (and a note), or says the pack is not usable and why, and can record a content-free outcome.
// No PIN and no IndexedDB here: everything comes from the referral API.
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import type { OutcomeRow, PackSummary, Situation } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, EvidenceLabel, Field, num, SimulatedBadge, Skeleton, StatusBadge, TextArea, TextInput } from '@/core/ui';
import { PartnerGate } from '../components/PartnerGate';
import { PartnerHeader } from '../components/PartnerHeader';
import {
  acknowledge, byToken, institutionFor, STATUS_TONE, isoWeek, MAX_BY, MAX_NOTE, NOT_USABLE_REASONS, notUsable, OUTCOMES, recordOutcome,
  webLink, type NotUsableReason, type PartnerFail, type PartnerHandover,
} from '../lib/partner';
import { when } from '../lib/when';

const PAGE = 'mx-auto flex max-w-site flex-col gap-6 px-4 pb-10 pt-6';
const SITUATIONS: Situation[] = ['image_online', 'fake_image', 'threat_to_share', 'money_demand', 'identity_exposure', 'helping_someone'];

/** A titled light card on the dark page. */
function Section({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <Card className="flex flex-col gap-3" data-testid={testId}>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      {children}
    </Card>
  );
}

/** The summary, laid out for a caseworker. Text only: there is no image field to show. */
function SummaryView({ s }: { s: PackSummary }) {
  const { t } = useTranslation('partner');
  const lang = useUi((st) => st.lang);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title={t('view.situations')}>
        {s.situations.length ? (
          <ul className="flex flex-col gap-1 font-ui text-base text-ink">{s.situations.map((x) => <li key={x}>{t(`situation.${x}`)}</li>)}</ul>
        ) : <p className="font-ui text-base text-muted">{t('view.none')}</p>}
        <h3 className="font-ui text-base font-semibold text-ink">{t('view.rules')}</h3>
        <p className="font-mono text-base text-ink">{s.firedRules.length ? s.firedRules.join(' · ') : t('view.none')}</p>
      </Section>

      <Section title={t('view.accounts', { n: num(s.registry.length, lang) })}>
        {s.registry.length ? (
          <ul className="flex flex-col gap-3">
            {s.registry.map((r, i) => (
              <li key={i} className="flex flex-col gap-1 rounded-input border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <EvidenceLabel label={r.label} />
                  <span className="font-ui text-sm text-muted">{t(`platform.${r.platform}`)}</span>
                </div>
                {r.username && <p className="break-all font-ui text-base text-ink">{r.username}</p>}
                {r.postUrl && <LinkText url={r.postUrl} />}
              </li>
            ))}
          </ul>
        ) : <p className="font-ui text-base text-muted">{t('view.none')}</p>}
      </Section>

      <Section title={t('view.items', { n: num(s.evidence.length, lang) })} testId="summary-items">
        {s.evidence.length ? (
          <ul className="flex flex-col gap-3">
            {s.evidence.map((e, i) => (
              <li key={i} className="flex flex-col gap-1 rounded-input border border-line p-3">
                <p className="font-ui text-sm text-muted">{t('view.sealed', { date: when(e.sealedAt, lang) })}</p>
                {e.sha256 && <p className="break-all font-mono text-sm text-ink"><span className="font-ui text-muted">{t('view.sha')}: </span>{e.sha256}</p>}
                {e.phash && <p className="break-all font-mono text-sm text-ink"><span className="font-ui text-muted">{t('view.phash')}: </span>{e.phash}</p>}
                {e.context.platform && <p className="font-ui text-sm text-ink">{t('view.seenOn', { platform: t(`platform.${e.context.platform}`) })}</p>}
                {e.context.account && <p className="break-all font-ui text-sm text-ink">{e.context.account}</p>}
                {e.context.url && <LinkText url={e.context.url} />}
                {e.context.caption && <p className="break-words font-ui text-sm text-ink"><span className="text-muted">{t('view.caption')}: </span>{e.context.caption}</p>}
                {e.context.note && <p className="break-words font-ui text-sm text-ink"><span className="text-muted">{t('view.note')}: </span>{e.context.note}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="font-ui text-base text-muted">{t('view.none')}</p>}
      </Section>

      {s.graph && (
        <Section title={t('view.graph', { n: num(s.graph.nodes, lang) })} testId="summary-graph">
          <ol className="flex flex-col gap-2">
            {s.graph.posts.map((p) => (
              <li key={p.n} className="flex flex-col gap-1 rounded-input border border-line p-3">
                <p className="font-ui text-sm text-ink">
                  <span className="font-semibold">{t('view.post', { n: num(p.n, lang) })}</span> · {t(`platform.${p.platform}`)} · {p.label}
                  {p.earliest && <span className="font-semibold"> · {t('view.earliest')}</span>}
                </p>
                <p className="font-ui text-sm text-muted">{when(p.at, lang)}</p>
                {p.url && <LinkText url={p.url} />}
              </li>
            ))}
          </ol>
          {s.graph.links.length > 0 && (
            <ul className="flex flex-col gap-1 font-ui text-sm text-ink">
              {s.graph.links.map((l, i) => <li key={i}>{t('view.link', { a: num(l.source, lang), b: num(l.target, lang), label: t(`view.edge.${l.label}`) })}</li>)}
            </ul>
          )}
          <p className="font-ui text-sm text-muted">{t('view.graphNote')}</p>
        </Section>
      )}
    </div>
  );
}

/** A link from the summary: clickable only when it is a web link, opened without passing this page along. */
function LinkText({ url }: { url: string }) {
  const href = webLink(url);
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="break-all font-ui text-sm text-primary underline">{url}</a>
  ) : <p className="break-all font-ui text-sm text-ink">{url}</p>;
}

/** Acknowledge (first name or role, and a note) or "Pack not usable" with a reason. */
function Answer({ h, onAnswered }: { h: PartnerHandover; onAnswered: (next: PartnerHandover) => void }) {
  const { t } = useTranslation('partner');
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [by, setBy] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<NotUsableReason | null>(null);
  const [showReasons, setShowReasons] = useState(false);

  const failed = (why: PartnerFail) => toast(t(why === 'offline' ? 'failed' : `view.${why}`), 'error');

  const onAck = async () => {
    const name = by.trim();
    if (!name || name.length > MAX_BY) { setError(true); return; }
    setBusy(true);
    const r = await acknowledge(h.token, name, note);
    setBusy(false);
    if (r.ok) onAnswered({ ...h, status: 'acknowledged', ack: r.data.ack });
    else failed(r.reason);
  };
  const onNotUsable = async () => {
    if (!reason) return;
    setBusy(true);
    const r = await notUsable(h.token, reason);
    setBusy(false);
    if (r.ok) onAnswered({ ...h, status: 'not_usable' });
    else failed(r.reason);
  };

  if (h.status === 'acknowledged' && h.ack) {
    return (
      <Section title={t('pack.ack.title')} testId="partner-acked">
        <div className="flex flex-wrap items-center gap-2">
          <CheckCircle2 size={18} aria-hidden className="text-primary" />
          <p className="font-ui text-base text-ink">{t('pack.ack.done', { date: when(h.ack.at, lang) })}</p>
          <SimulatedBadge />
        </div>
      </Section>
    );
  }
  if (h.status === 'not_usable') {
    return <Section title={t('notUsable.button')}><p className="font-ui text-base text-ink">{t('notUsable.done')}</p></Section>;
  }
  return (
    <Section title={t('pack.ack.title')}>
      <Field label={t('pack.ack.field')} hint={t('pack.ack.hint')} error={error ? t('pack.ack.error') : undefined}>
        {(c) => <TextInput {...c} value={by} maxLength={MAX_BY} autoComplete="off" onChange={(e) => { setBy(e.target.value); setError(false); }} />}
      </Field>
      <Field label={t('pack.ack.note')}>
        {(c) => <TextArea {...c} value={note} maxLength={MAX_NOTE} rows={3} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <Button disabled={busy} onClick={() => void onAck()} className="self-start">{t('pack.ack.submit')}</Button>

      <div className="flex flex-col gap-3 border-t border-line pt-3">
        {!showReasons ? (
          <Button variant="secondary" onClick={() => setShowReasons(true)} className="self-start">{t('notUsable.button')}</Button>
        ) : (
          <>
            <p className="font-ui text-base font-medium text-ink">{t('notUsable.question')}</p>
            <ChoiceChips
              label={t('notUsable.question')}
              options={NOT_USABLE_REASONS.map((r) => ({ value: r, label: t(`notUsable.reason.${r}`) }))}
              value={reason}
              onChange={setReason}
              onSkip={() => { setShowReasons(false); setReason(null); }}
            />
            <Button variant="secondary" disabled={!reason || busy} onClick={() => void onNotUsable()} className="self-start">{t('notUsable.submit')}</Button>
          </>
        )}
      </div>
    </Section>
  );
}

/** Record outcome: one content-free row (case type, outcome, the recipient's fictional office code, this ISO week). */
function OutcomeForm({ h }: { h: PartnerHandover }) {
  const { t } = useTranslation('partner');
  const toast = useUi((s) => s.toast);
  const [caseType, setCaseType] = useState<Situation | null>(null);
  const [outcome, setOutcome] = useState<OutcomeRow['outcome'] | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const types = h.summary.situations.length ? h.summary.situations : SITUATIONS;

  const onRecord = async () => {
    if (!caseType || !outcome) return;
    setBusy(true);
    const r = await recordOutcome({ caseType, outcome, institution: institutionFor(h.recipient), week: isoWeek(new Date()) });
    setBusy(false);
    if (r.ok) setDone(true);
    else toast(t('failed'), 'error');
  };

  return (
    <Section title={t('outcome.title')}>
      <p className="font-ui text-sm text-muted">{t('outcome.intro')}</p>
      {done ? (
        <p role="status" className="font-ui text-base text-ink">{t('outcome.done')}</p>
      ) : (
        <>
          <p className="font-ui text-base font-medium text-ink">{t('outcome.caseType')}</p>
          <ChoiceChips label={t('outcome.caseType')} options={types.map((s) => ({ value: s, label: t(`situation.${s}`) }))}
            value={caseType} onChange={setCaseType} onSkip={() => setCaseType(null)} />
          <p className="font-ui text-base font-medium text-ink">{t('outcome.outcome')}</p>
          <ChoiceChips label={t('outcome.outcome')} options={OUTCOMES.map((o) => ({ value: o, label: t(`outcome.value.${o}`) }))}
            value={outcome} onChange={setOutcome} onSkip={() => setOutcome(null)} />
          <Button disabled={!caseType || !outcome || busy} onClick={() => void onRecord()} className="self-start">{t('outcome.submit')}</Button>
        </>
      )}
    </Section>
  );
}

/** `/partner/h/:token`, behind the partner sign-in. */
export default function PartnerHTokenPage() {
  return <PartnerGate><HandoverView /></PartnerGate>;
}

function HandoverView() {
  const { token = '' } = useParams();
  const { t } = useTranslation('partner');
  const lang = useUi((s) => s.lang);
  const [state, setState] = useState<PartnerHandover | PartnerFail | null>(null);

  useEffect(() => {
    let live = true;
    byToken(token).then((r) => live && setState(r.ok ? r.data : r.reason));
    return () => { live = false; };
  }, [token]);

  const back = (
    <Link to="/partner" className="inline-flex min-h-11 items-center gap-2 self-start font-ui text-base text-paper underline">
      <ArrowLeft size={18} aria-hidden />{t('view.back')}
    </Link>
  );

  if (!state) {
    return <main className={PAGE}>{back}<Skeleton className="h-64 w-full" /></main>;
  }
  if (typeof state === 'string') {
    return (
      <main className={PAGE}>
        {back}
        <PartnerHeader title={t('inbox.title')} />
        <Card><p role="alert" className="font-ui text-base text-ink">{t(`view.${state}`)}</p></Card>
      </main>
    );
  }
  const h = state;
  return (
    <main className={PAGE} data-testid="partner-handover">
      {back}
      <PartnerHeader title={t('view.title', { code: h.caseCode })} intro={t('view.for', { recipient: t(`recipient.${h.recipient}`) })} />
      <div className="flex flex-wrap gap-2 font-ui text-sm text-night-muted">
        <span>{t('inbox.received', { date: when(h.createdAt, lang) })}</span><span aria-hidden>·</span>
        <span>{t('inbox.expires', { date: when(h.expiresAt, lang) })}</span>
        <StatusBadge tone={STATUS_TONE[h.status]}>{t(`pstatus.${h.status}`)}</StatusBadge>
      </div>
      <p className="rounded-input border border-night-muted px-3 py-2 font-ui text-base text-paper">{t('view.noImages')}</p>
      <SummaryView s={h.summary} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Answer h={h} onAnswered={setState} />
        <OutcomeForm h={h} />
      </div>
    </main>
  );
}
