// `/app/assist` the response assistant (CP-14, spec 8.6 step 6; proposal 6.0 step 5; FR-16.1 to 16.5).
// Verified answers only, each with its source and date; emergency words open the emergency window before any answer;
// questions stay in this screen's memory (never stored, never sent) and vanish when it closes.
import { BookCheck, Gavel, Phone, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Platform } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { BottomActionBar, Button, Card, date, IconButton, PageHeader, StatusBadge, TextArea, Toggle } from '@/core/ui';
import { answer, digits, isEmergency, lawMate, llmOffered, semantic, suggestions, type Answer, type CaseContext, type KbEntry, type LawCard, type LawReply } from '../lib/assist';

/** Helplines shown when there is no verified answer (numbers from the legal directory, proposal [12][13]). */
const HELP = [
  { key: 'h999', tel: '999' }, { key: 'h109', tel: '109' }, { key: 'pcsw', tel: '01320000888' }, { key: 'h16699', tel: '16699' },
] as const;

type Turn = { id: number; q: string; a: Answer; law?: LawReply };

/** The assistant. */
export default function AssistPage() {
  const { t } = useTranslation(['assist', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [ctx, setCtx] = useState<CaseContext>({ situations: [], platforms: [] });
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [offerLlm, setOfferLlm] = useState(false);
  const [useLlm, setUseLlm] = useState(false); // consent for the next question only; never pre-ticked

  const lastRef = useRef<HTMLLIElement>(null);

  useEffect(() => { llmOffered().then(setOfferLlm).catch(() => undefined); }, []);
  // the newest question scrolls to the top, so its answer reads from the start (smooth only when motion is welcome)
  useEffect(() => {
    if (!turns.length && !busy) return;
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    lastRef.current?.scrollIntoView?.({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }, [turns.length, busy]);

  // The case boosts the ranking; it is read here and never leaves the phone.
  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getActiveCase(), caseStore.listEvidence(), caseStore.getGraph()])
      .then(([c, evidence, graph]) => {
        if (!live) return;
        const platforms = [...evidence.map((e) => e.context.platform), ...graph.nodes.map((n) => n.platform)].filter(Boolean) as Platform[];
        setCtx({ situations: c?.triage?.situations ?? [], platforms: [...new Set(platforms)] });
      })
      .catch(() => undefined); // locked: the shell takes over; the assistant still works without the case
    return () => { live = false; };
  }, []);

  const ask = async (q: string) => {
    // Emergency words open the window before anything is sent anywhere (T-EMERGENCY-KW).
    if (isEmergency(q)) return navigate('/app/danger', { state: { back: true } });
    setBusy(true);
    setPending(q); // shown as sent at once, like any chat
    setText('');
    // Earlier turns go with the question, so a follow-up ("and the penalty?") makes sense; nothing is stored.
    const history = turns.slice(-3).map((x) => ({ q: x.q, a: x.law?.ai ?? null }));
    const [sem, law] = await Promise.all([
      semantic(q, false).catch(() => undefined), // the checked entries by meaning; unavailable: keywords alone
      lawMate(q, lang, offerLlm && useLlm, history).catch(() => undefined), // the law, and the AI only with consent
    ]);
    let a = answer(q, lang, ctx, sem);
    // Entries the AI cited come first; then the case-ranked ones (at most three in all).
    if (law?.entries.length) a = { kind: 'answers', entries: [...new Set([...law.entries, ...(a.kind === 'answers' ? a.entries : [])])].slice(0, 3) };
    setTurns((all) => [...all, { id: all.length, q, a, law }]);
    setPending(null);
    setBusy(false);
    setUseLlm(false);
  };

  const show = (e: KbEntry) => setTurns((all) => [...all, { id: all.length, q: e.title[lang], a: { kind: 'answers', entries: [e] } }]);

  return (
    <>
      <main className="mx-auto flex max-w-app flex-col gap-4 px-4 pb-6 pt-2">
        <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />
        <p role="note" className="flex items-start gap-2 text-sm text-muted" data-testid="assist-honesty">
          <BookCheck aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />
          {t('honesty')}
        </p>

        <ol className="flex flex-col gap-4" aria-live="polite" data-testid="assist-turns">
          {/* the assistant opens the conversation, with the common questions as quick replies */}
          <li className="flex flex-col gap-3">
            <Bot>
              <p className="text-ink">{t('greeting')}</p>
            </Bot>
            <QuickReplies label={t('start')} entries={suggestions(ctx)} />
          </li>
          {turns.map((turn, i) => (
            <li key={turn.id} ref={!busy && i === turns.length - 1 ? lastRef : undefined} className="flex scroll-mt-28 flex-col gap-3">
              <Mine q={turn.q} />
              {turn.law?.ai && (
                <Bot>
                  <span className="flex flex-col gap-2" data-testid="assist-ai">
                    <span className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles aria-hidden size={16} />{t('aiLabel')}</span>
                    <span className="whitespace-pre-line text-ink">{turn.law.ai}</span>
                    <StatusBadge tone="warn">{t('review')}</StatusBadge>
                  </span>
                </Bot>
              )}
              {turn.law?.notCovered && !turn.law.ai && <Bot><p className="text-ink">{t('notCovered')}</p></Bot>}
              {turn.a.kind === 'answers' ? (
                <>
                  {!turn.law?.ai && <Bot><p className="text-ink">{t('found_one')}</p></Bot>}
                  <AnswerCard e={turn.a.entries[0]} />
                  {turn.a.entries.length > 1 && <QuickReplies label={t('related')} entries={turn.a.entries.slice(1)} />}
                </>
              ) : !turn.law?.law.length && !turn.law?.ai && <Fallback />}
              {!!turn.law?.law.length && <LawCards cards={turn.law.law.slice(0, 3)} />}
            </li>
          ))}
          {busy && (
            <li ref={lastRef} className="flex scroll-mt-28 flex-col gap-3">
              {pending && <Mine q={pending} />}
              <Bot>
                <span className="flex items-center gap-1 py-1" role="status" aria-label={t('thinking')}>
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-muted motion-safe:animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />)}
                </span>
              </Bot>
            </li>
          )}
        </ol>
      </main>

      <BottomActionBar className="pb-3">
        <form className="flex flex-col gap-2" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) void ask(text); }}>
          {offerLlm && <Toggle checked={useLlm} onCheckedChange={setUseLlm} label={t('llm.label')} description={t('llm.body')} />}
          <label htmlFor="assist-q" className="sr-only">{t('label')}</label>
          <div className="flex items-end gap-2">
            <TextArea id="assist-q" rows={1} maxLength={500} autoComplete="off" value={text} placeholder={t('placeholder')}
              onChange={(e) => setText(e.target.value)} aria-describedby="assist-q-hint" data-testid="assist-input"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (text.trim() && !busy) void ask(text); } }}
              className="!min-h-11 max-h-32 flex-1 resize-none rounded-[22px] px-4 py-2.5" />
            <IconButton type="submit" variant="primary" label={t('ask')} disabled={!text.trim() || busy} data-testid="assist-ask" className="shrink-0 rounded-full">
              <Send aria-hidden size={18} />
            </IconButton>
          </div>
          <p id="assist-q-hint" className="text-xs text-muted">{t('hint')}</p>
        </form>
      </BottomActionBar>
    </>
  );

  /** Tappable follow-ups under the assistant's message; a tap asks that question. */
  function QuickReplies({ label, entries }: { label: string; entries: KbEntry[] }) {
    return (
      <div className="flex flex-col gap-2 pl-11">
        <p className="text-sm text-muted">{label}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
          {entries.map((e) => (
            <button key={e.id} type="button" onClick={() => show(e)}
              className="min-h-11 rounded-full border border-edge bg-surface px-4 py-2 text-left font-ui text-sm text-primary hover:bg-primary-soft">
              {e.title[lang]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  /** One message from the person: a bubble on the right. */
  function Mine({ q }: { q: string }) {
    return (
      <p className="max-w-[85%] self-end whitespace-pre-wrap break-words rounded-card rounded-br-md bg-primary px-4 py-2 text-surface">
        <span className="sr-only">{t('you')}: </span>{q}
      </p>
    );
  }

  /** One message from the assistant: a small avatar and a bubble on the left. */
  function Bot({ children }: { children: ReactNode }) {
    return (
      <div className="flex items-end gap-2">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><BookCheck size={18} /></span>
        <div className="max-w-[85%] rounded-card rounded-bl-md border border-line bg-surface px-4 py-3 shadow-soft">
          <span className="sr-only">{t('assistant')}: </span>{children}
        </div>
      </div>
    );
  }

  function AnswerCard({ e }: { e: KbEntry }) {
    return (
      <Card className="ml-11 flex flex-col gap-3 rounded-bl-md p-4" data-testid="assist-answer" data-entry={e.id}>
        <h3 className="font-ui text-base font-semibold text-ink">{e.title[lang]}</h3>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-ink">{e.steps[lang].map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="text-sm text-muted">{t('source', { source: e.source, date: date(e.lastVerified, lang) })}</p>
        <div className="flex flex-wrap gap-2">
          {e.route && <Button variant="secondary" onClick={() => navigate(e.route!)}>{t('open')}</Button>}
          {e.tel && (
            <a href={`tel:${e.tel}`} className="inline-flex min-h-11 items-center gap-2 rounded-input border border-edge bg-surface px-4 font-ui font-semibold text-primary">
              <Phone aria-hidden size={18} />{t('call', { number: digits(e.tel, lang) })}
            </a>
          )}
        </div>
      </Card>
    );
  }

  /** "What the law says": the law passages Law-Mate found or the AI cited, each with its [n] source. */
  function LawCards({ cards }: { cards: LawCard[] }) {
    return (
      <div className="ml-11 flex flex-col gap-2" data-testid="assist-law">
        <p className="flex items-center gap-2 text-sm font-semibold text-muted"><Gavel aria-hidden size={16} />{t('law')}</p>
        {cards.map((c) => (
          <Card key={c.id} className="flex flex-col gap-1.5 p-3" data-law={c.id}>
            <h3 className="font-ui text-base font-semibold text-ink">{c.title}</h3>
            {c.body && <p className="text-sm text-ink">{c.body}</p>}
            {c.pen && <p className="rounded-input bg-sun px-2 py-1 text-sm text-ink">{c.pen}</p>}
            {c.refs?.map((r) => { const ref = `[${digits(String(r.n), lang)}] ${r.label}`; return <p key={r.n} className="text-xs text-muted">{ref}</p>; })}
            {c.tel && (
              <a href={`tel:${c.tel}`} className="inline-flex min-h-11 items-center gap-2 self-start font-ui font-semibold text-primary">
                <Phone aria-hidden size={16} />{t('call', { number: digits(c.tel, lang) })}
              </a>
            )}
          </Card>
        ))}
      </div>
    );
  }

  function Fallback() {
    return (
      <Card className="ml-11 flex flex-col gap-3 rounded-bl-md p-4" data-testid="assist-fallback">
        <p className="text-ink">{t('fallback')}</p>
        <ul className="flex flex-col gap-2">
          {HELP.map((h) => (
            <li key={h.key}>
              <a href={`tel:${h.tel}`} className="flex min-h-11 items-center gap-3 rounded-input border border-edge bg-surface px-4 py-2 font-ui text-ink">
                <Phone aria-hidden size={18} className="shrink-0 text-primary" />{t(`help.${h.key}`)}
              </a>
            </li>
          ))}
        </ul>
        <Button variant="ghost" className="self-start" onClick={() => navigate('/app/services')}>{t('services')}</Button>
      </Card>
    );
  }
}
