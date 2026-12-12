// "Law-Mate" tab of Know the law: a chat about the law in your own words, with follow-up questions. The server finds
// the closest passages of this whole section (laws, situations, steps, offices, answers) by meaning (e5, no AI
// writing). Only if the person switches the AI on does Claude write a short answer, and only from those same texts; the
// server rejects any answer that cites nothing, uses a banned word or a number that is not in the texts. Without the
// server, a plain word search over the same texts runs here on the phone. Nothing is saved: the chat lives in memory.
import { AnimatePresence, motion } from 'framer-motion';
import type { TFunction } from 'i18next';
import { ArrowRight, Bot, ChevronDown, Phone, RotateCcw, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/core/api';
import { Field, TextArea, Toggle } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { ACTS, actOf, CHECKLIST, FAQ, fold, SITUATIONS, SUPPORT, WHO } from '../law';
import { FactMeta } from './LawActs';
import { Source } from './Source';

const MAX = 500;
const AID = '16699';
const EMERGENCY = '999';
const SHOW = 4;
const KEEP = 4;
const STARTERS = ['threat', 'police', 'ai'];

/** What the server returns for POST /assist/law. */
/** The server's own card, used for passages this page has no text for (the app's help steps, kb-*). */
interface Card { id: string; title: string; body?: string; steps?: string[]; source?: string; tel?: string | null }
interface LawResult { available: boolean; mode: 'search' | 'llm' | 'none'; ids: string[]; answer: string | null; answerable: boolean | null; cards?: Card[] }
type Reply = { kind: 'answer'; ids: string[]; ai: string | null; local: boolean; cards?: Card[] } | { kind: 'none' };
interface Turn { id: number; q: string; reply: Reply | null }

/** One passage as a card: title, body, sources, and where it leads (a law section or a phone number). */
interface View { title: string; body: string; refs: number[]; section?: string; tel?: string }

/** The card for any passage id the server can return (the same ids as apps/api/app/modules/assist/lawmate.py). */
function view(id: string, t: TFunction<'home'>, lng?: string): View | null {
  const tx = (k: string) => (lng ? t(k, { lng }) : t(k));
  if (id.startsWith('faq-')) {
    const f = FAQ.find((x) => `faq-${x.id}` === id);
    return f ? { title: tx(`law.faq.${f.id}.q`), body: tx(`law.faq.${f.id}.a`), refs: f.refs, section: f.section } : null;
  }
  if (id.startsWith('support-')) {
    const w = SUPPORT.find((x) => `support-${x.id}` === id);
    return w ? { title: tx(`law.support.${w.id}.name`), body: tx(`law.support.${w.id}.role`), refs: [w.ref] } : null;
  }
  if (id.startsWith('who-')) {
    const w = WHO.find((x) => `who-${x.id}` === id);
    return w ? { title: tx(`law.who.${w.id}.name`), body: tx(`law.who.${w.id}.role`), refs: [w.ref], tel: w.tel } : null;
  }
  if (id.startsWith('sit-')) {
    const s = SITUATIONS.find((x) => `sit-${x.id}` === id);
    return s ? { title: tx(`law.sit.${s.id}.label`), body: `${tx(`law.sit.${s.id}.lead`)} ${tx(`law.sit.${s.id}.first`)}`, refs: [...new Set(s.sections.map((x) => actOf(x)?.ref ?? 3))], section: s.sections[0] } : null;
  }
  if (id === 'court-evidence') return { title: tx('law.court.evTitle'), body: ['e1', 'e2', 'e3'].map((e) => tx(`law.court.${e}`)).join(' '), refs: [5] };
  if (id === 'court-limits') return { title: tx('law.court.limitsTitle'), body: ['takedown', 'blocking'].map((e) => tx(`law.court.${e}`)).join(' '), refs: [3, 7] };
  if (id === 'court-tribunals') return { title: tx('law.court.title'), body: tx('law.court.tribunals'), refs: [14] };
  if (id === 'court-pca') return { title: tx('law.court.title'), body: tx('law.court.pca'), refs: [4] };
  if (id.startsWith('court-')) {
    const s = id.slice(6);
    return { title: tx(`law.court.${s}.t`), body: tx(`law.court.${s}.b`), refs: [3] };
  }
  if (id === 'ready') return { title: tx('law.ready.title'), body: tx('law.ready.intro'), refs: [...new Set(CHECKLIST.map((c) => c.ref))] };
  if (id === 'law-updated') return { title: tx('law.title'), body: tx('law.updated'), refs: [3] };
  const act = actOf(id);
  return act ? { title: `${tx(`law.acts.${act.id}.name`)}, ${tx(`law.sec.${id}.name`)}`, body: tx(`law.sec.${id}.means`), refs: [act.ref], section: id } : null;
}

/** Every passage id, for the offline word search. */
const ALL_IDS = [
  ...ACTS.flatMap((a) => a.sections), ...SITUATIONS.map((s) => `sit-${s.id}`), ...WHO.map((w) => `who-${w.id}`),
  ...SUPPORT.map((w) => `support-${w.id}`), ...FAQ.map((f) => `faq-${f.id}`), 'court-evidence', 'court-limits', 'ready',
];

/** Offline fallback: passages ranked by how many of the question's words (3+ letters) they contain, in either language. */
function localSearch(t: TFunction<'home'>, question: string): string[] {
  const words = [...new Set(fold(question).split(/[\s,.?!।]+/).filter((w) => w.length >= 3))];
  return ALL_IDS
    .map((id) => {
      const hay = fold(['en', 'bn'].map((l) => { const v = view(id, t, l); return v ? `${v.title} ${v.body}` : ''; }).join(' '));
      return { id, n: words.filter((w) => hay.includes(w)).length };
    })
    .filter((x) => x.n >= Math.min(2, words.length))
    .sort((a, b) => b.n - a.n)
    .slice(0, SHOW)
    .map((x) => x.id);
}

/** One source card. */
function Passage({ id, card, onRead }: { id: string; card?: Card; onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const v = view(id, t) ?? (card && { title: card.title, body: card.body ?? card.steps?.join(' ') ?? '', refs: [], tel: card.tel ?? undefined });
  if (!v) return null;
  return (
    <li data-mate-passage={id} className="flex flex-col gap-1.5 rounded-input border border-line bg-surface p-3">
      <span className="font-display text-base font-semibold text-ink">{v.title}</span>
      <span className="line-clamp-4 text-sm text-ink">{v.body}</span>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap gap-x-3">{v.refs.map((n) => <Source key={n} n={n} />)}{!v.refs.length && card?.source && <span className="text-xs text-muted">{card.source}</span>}</span>
        {v.tel ? (
          <a href={`tel:${v.tel}`} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
            <Phone aria-hidden size={16} />
            {digits(v.tel, lang)}
          </a>
        ) : v.section ? (
          <button type="button" onClick={() => onRead(v.section as string)} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
            {t('law.sit.toLaw')}
            <ArrowRight aria-hidden size={16} />
          </button>
        ) : null}
      </span>
    </li>
  );
}

/** Law-Mate's reply to one question: the AI answer (if any) and its sources, a few at a time. */
function Answer({ reply, onRead }: { reply: Reply; onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [all, setAll] = useState(false);
  if (reply.kind === 'none') {
    return <p className="max-w-[92%] rounded-card rounded-bl-md bg-surface p-4 text-base text-ink shadow-soft" data-mate="none">{t('law.mate.none', { number: digits(AID, lang) })}</p>;
  }
  const shown = all ? reply.ids : reply.ids.slice(0, SHOW);
  return (
    <div className="flex max-w-[96%] flex-col gap-3 rounded-card rounded-bl-md bg-surface p-4 shadow-soft">
      {reply.ai && (
        <div className="flex flex-col gap-2" data-mate="ai">
          <span className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles aria-hidden size={16} />{t('law.mate.aiLabel')}</span>
          <p className="whitespace-pre-line text-base text-ink">{reply.ai}</p>
          <FactMeta />
        </div>
      )}
      <p className="text-sm font-semibold text-muted">{t(reply.ai ? 'law.mate.cited' : reply.local ? 'law.mate.local' : 'law.mate.found')}</p>
      <ul className="grid gap-2 md:grid-cols-2">{shown.map((id) => <Passage key={id} id={id} card={reply.cards?.find((c) => c.id === id)} onRead={onRead} />)}</ul>
      {reply.ids.length > SHOW && !all && (
        <button type="button" onClick={() => setAll(true)} className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-primary underline-offset-4 hover:underline">
          <ChevronDown aria-hidden size={16} />
          {t('law.mate.more', { n: digits(String(reply.ids.length - SHOW), lang) })}
        </button>
      )}
    </div>
  );
}

/** The chat: thread, AI switch and ask box. Earlier turns go with a follow-up so "and the penalty?" makes sense. */
export function LawMate({ onRead }: { onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [text, setText] = useState('');
  const [offered, setOffered] = useState(false);
  const [ai, setAi] = useState(false); // never on by itself (no pre-ticked consent)
  const [turns, setTurns] = useState<Turn[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const next = useRef(0);
  const busy = turns.some((x) => x.reply === null);

  useEffect(() => {
    let live = true;
    void api.get<{ llm: boolean }>('/assist/info').then((r) => { if (live) setOffered(r.ok && r.data.llm); });
    return () => { live = false; };
  }, []);
  // Keep the newest message in view inside the chat box, without moving the page.
  useEffect(() => {
    const el = box.current;
    el?.scrollTo?.({ top: el.scrollHeight, behavior: m.reduced ? 'auto' : 'smooth' });
  }, [turns, m.reduced]);

  const ask = async (q: string) => {
    const question = q.trim().slice(0, MAX);
    if (!question || busy) return;
    const history = turns.filter((x) => x.reply).slice(-3)
      .map((x) => ({ q: x.q, a: x.reply?.kind === 'answer' ? x.reply.ai?.slice(0, 2000) ?? null : null }));
    const id = next.current++;
    setTurns((th) => [...th, { id, q: question, reply: null }].slice(-KEEP));
    setText('');
    const r = await api.post<LawResult>('/assist/law', { text: question, lang, llm: offered && ai, history });
    let reply: Reply;
    if (r.ok && r.data.available && r.data.mode !== 'none') {
      const d = r.data;
      reply = d.mode === 'llm' && !d.answerable ? { kind: 'none' } : { kind: 'answer', ids: d.ids, ai: d.mode === 'llm' ? d.answer : null, local: false, cards: d.cards };
    } else if (r.ok && !r.data.available) {
      reply = { kind: 'none' }; // the server ran and found nothing close enough
    } else {
      const ids = localSearch(t, question); // no server: plain word search on the phone
      reply = ids.length ? { kind: 'answer', ids, ai: null, local: true } : { kind: 'none' };
    }
    if (reply.kind === 'answer' && reply.ids.length === 0 && !reply.ai) reply = { kind: 'none' };
    setTurns((th) => th.map((x) => (x.id === id ? { ...x, reply } : x)));
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(text); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-surface"><Bot size={24} /></span>
        <span className="flex flex-col gap-1">
          <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.mate.title')}</h3>
          <span className="text-base text-muted">{t('law.mate.intro')}</span>
        </span>
      </div>
      <p className="flex items-start gap-2 rounded-input bg-warning-bg p-3 text-sm text-ink">
        <Phone aria-hidden size={16} className="mt-0.5 shrink-0" />
        <span>{t('law.mate.emergency', { number: digits(EMERGENCY, lang) })}</span>
      </p>

      <div className="flex flex-col overflow-hidden rounded-panel border border-line bg-primary-soft shadow-soft">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
          <span className="flex items-center gap-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-surface"><Bot size={20} /></span>
            <span className="flex flex-col">
              <span className="font-semibold text-ink">{t('law.mate.bot')}</span>
              <span className="text-sm text-muted">{t('law.mate.botSub')}</span>
            </span>
          </span>
          {turns.length > 0 && (
            <button type="button" onClick={() => setTurns([])} disabled={busy} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-edge px-3 text-sm font-semibold text-primary hover:bg-primary-soft disabled:opacity-60">
              <RotateCcw aria-hidden size={14} />
              {t('law.mate.newChat')}
            </button>
          )}
        </div>

        <div ref={box} aria-live="polite" className="flex max-h-[40rem] min-h-72 flex-col gap-4 overflow-y-auto p-4" data-testid="mate-reply">
          {turns.length === 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-muted">{t('law.mate.try')}</p>
              <div className="flex flex-wrap gap-2">
                {STARTERS.map((id) => (
                  <button key={id} type="button" onClick={() => void ask(t(`law.faq.${id}.q`))} className="min-h-11 rounded-full border border-line bg-surface px-3 py-1 text-left text-sm font-semibold text-ink hover:bg-paper">
                    {t(`law.faq.${id}.q`)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
            {turns.map((x) => (
              <motion.div key={x.id} layout={m.reduced ? false : 'position'} initial={{ opacity: 0, y: m.reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_DAWN }} className="flex flex-col gap-2">
                <div className="flex flex-col items-end gap-1">
                  <span className="text-xs font-semibold text-muted">{t('law.faq.you')}</span>
                  <p className="max-w-[85%] rounded-card rounded-br-md bg-primary px-4 py-2 text-base text-surface">{x.q}</p>
                </div>
                {x.reply ? <Answer reply={x.reply} onRead={onRead} /> : (
                  <span aria-label={t('law.mate.busy')} className="flex w-16 justify-center gap-1 rounded-card rounded-bl-md bg-surface px-3 py-3">
                    {[0, 1, 2].map((d) => <span key={d} className="size-2 rounded-full bg-muted motion-safe:animate-pulse" style={{ animationDelay: `${d * 150}ms` }} />)}
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3 border-t border-line bg-surface p-4">
          {offered && <Toggle checked={ai} onCheckedChange={setAi} label={t('law.mate.ai')} description={t('law.mate.aiHint')} />}
          <Field label={t(turns.length ? 'law.mate.followUp' : 'law.mate.label')} hint={t('law.mate.hint', { max: digits(String(MAX), lang) })}>
            {(c) => (
              <TextArea
                {...c}
                value={text}
                maxLength={MAX}
                autoComplete="off"
                rows={2}
                className="min-h-16"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void ask(text); } }}
                data-testid="mate-input"
              />
            )}
          </Field>
          <button type="submit" disabled={busy || !text.trim()} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-input bg-primary px-5 font-semibold text-surface hover:bg-primary-hover disabled:opacity-60" data-testid="mate-ask">
            <Send aria-hidden size={18} />
            {t(busy ? 'law.mate.busy' : 'law.mate.ask')}
          </button>
        </form>
      </div>
      <p className="text-sm text-muted">{t('law.mate.after', { number: digits(AID, lang) })}</p>
    </div>
  );
}
