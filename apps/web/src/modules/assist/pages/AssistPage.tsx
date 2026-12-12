// `/app/assist` the response assistant (CP-14, spec 8.6 step 6; proposal 6.0 step 5; FR-16.1 to 16.5).
// Verified answers only, each with its source and date; emergency words open the emergency window before any answer;
// questions stay in this screen's memory (never stored, never sent) and vanish when it closes.
import { BookCheck, Phone, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Platform } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, date, PageHeader, TextArea, Toggle } from '@/core/ui';
import { answer, digits, isEmergency, llmOffered, semantic, suggestions, type Answer, type CaseContext, type KbEntry } from '../lib/assist';

/** Helplines shown when there is no verified answer (numbers from the legal directory, proposal [12][13]). */
const HELP = [
  { key: 'h999', tel: '999' }, { key: 'h109', tel: '109' }, { key: 'pcsw', tel: '01320000888' }, { key: 'h16699', tel: '16699' },
] as const;

type Turn = { id: number; q: string; a: Answer };

/** The assistant. */
export default function AssistPage() {
  const { t } = useTranslation(['assist', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [ctx, setCtx] = useState<CaseContext>({ situations: [], platforms: [] });
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [offerLlm, setOfferLlm] = useState(false);
  const [useLlm, setUseLlm] = useState(false); // consent for the next question only; never pre-ticked

  useEffect(() => { llmOffered().then(setOfferLlm).catch(() => undefined); }, []);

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
    const sem = await semantic(q, offerLlm && useLlm).catch(() => undefined); // unavailable: keywords alone
    setBusy(false);
    setTurns((all) => [...all, { id: all.length, q, a: answer(q, lang, ctx, sem) }]);
    setText('');
    setUseLlm(false);
  };

  const show = (e: KbEntry) => setTurns((all) => [...all, { id: all.length, q: e.title[lang], a: { kind: 'answers', entries: [e] } }]);

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-16 pt-2">
      <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />
      <p role="note" className="rounded-card border border-line bg-surface p-4 text-ink" data-testid="assist-honesty">
        <BookCheck aria-hidden size={18} className="mr-2 inline-block text-primary" />
        {t('honesty')}
      </p>

      <section className="flex flex-col gap-2" aria-labelledby="assist-start">
        <h2 id="assist-start" className="font-ui text-base font-medium text-ink">{t('start')}</h2>
        <div className="flex flex-wrap gap-2">
          {suggestions(ctx).map((e) => (
            <Button key={e.id} variant="secondary" onClick={() => show(e)}>{e.title[lang]}</Button>
          ))}
        </div>
      </section>

      <ol className="flex flex-col gap-4" aria-live="polite" data-testid="assist-turns">
        {turns.map((turn) => (
          <li key={turn.id} className="flex flex-col gap-3">
            <p className="self-end rounded-card bg-primary px-4 py-2 text-surface">{turn.q}</p>
            {turn.a.kind === 'answers' ? turn.a.entries.map((e) => <AnswerCard key={e.id} e={e} />) : <Fallback />}
          </li>
        ))}
      </ol>

      <form className="flex flex-col gap-3" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) void ask(text); }}>
        <label htmlFor="assist-q" className="font-ui text-base font-medium text-ink">{t('label')}</label>
        <TextArea id="assist-q" rows={3} maxLength={500} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)}
          aria-describedby="assist-q-hint" data-testid="assist-input" />
        <p id="assist-q-hint" className="text-sm text-muted">{t('hint')}</p>
        {offerLlm && (
          <Toggle checked={useLlm} onCheckedChange={setUseLlm} label={t('llm.label')} description={t('llm.body')} />
        )}
        <Button type="submit" className="self-start" disabled={!text.trim() || busy} data-testid="assist-ask">
          <Send aria-hidden size={18} />{t('ask')}
        </Button>
      </form>
    </main>
  );

  function AnswerCard({ e }: { e: KbEntry }) {
    return (
      <Card className="flex flex-col gap-3 p-5" data-testid="assist-answer" data-entry={e.id}>
        <h3 className="font-display text-lg text-ink">{e.title[lang]}</h3>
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

  function Fallback() {
    return (
      <Card className="flex flex-col gap-3 p-5" data-testid="assist-fallback">
        <p className="font-display text-lg text-ink">{t('fallback')}</p>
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
