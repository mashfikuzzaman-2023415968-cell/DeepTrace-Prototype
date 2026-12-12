// "Law-Mate" tab of Know the law: ask in your own words. The server finds the closest sections, answers and support
// places by meaning (e5, no AI writing). Only if the person switches the AI on does Claude write a short answer, and
// only from those same texts; the server rejects any answer that cites nothing, uses a banned word or a number that
// is not in the texts. Without the server, a plain word search over the same texts runs here on the phone.
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bot, Phone, Search, Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { api } from '@/core/api';
import { Field, TextArea, Toggle } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { ACTS, FAQ, fold, SUPPORT } from '../law';
import { FactMeta, LawSection } from './LawActs';
import { Source } from './Source';

const MAX = 500;
const AID = '16699';
const EMERGENCY = '999';
const SHOW = 4;
const STARTERS = ['threat', 'police', 'ai'];

/** What the server returns for POST /assist/law. */
interface LawResult { available: boolean; mode: 'search' | 'llm' | 'none'; ids: string[]; answer: string | null; answerable: boolean }
type Reply = { kind: 'answer'; ids: string[]; ai: string | null; local: boolean } | { kind: 'none' };

/** Every passage id with the words a person might use for it, in both languages (built from the i18n texts). */
function passages(t: TFunction<'home'>): { id: string; text: string }[] {
  const both = (k: string) => ['en', 'bn'].map((lng) => t(k, { lng })).join(' ');
  return [
    ...ACTS.flatMap((a) => a.sections.map((s) => ({ id: s, text: [`law.acts.${a.id}.name`, `law.sec.${s}.name`, `law.sec.${s}.says`, `law.sec.${s}.means`].map(both).join(' ') }))),
    ...FAQ.map((f) => ({ id: `faq-${f.id}`, text: both(`law.faq.${f.id}.q`) + ' ' + both(`law.faq.${f.id}.a`) })),
    ...SUPPORT.map((w) => ({ id: `support-${w.id}`, text: both(`law.support.${w.id}.name`) + ' ' + both(`law.support.${w.id}.role`) })),
  ];
}

/** Offline fallback: passages ranked by how many of the question's words (3+ letters) they contain. */
function localSearch(all: { id: string; text: string }[], question: string): string[] {
  const words = [...new Set(fold(question).split(/[\s,.?!।]+/).filter((w) => w.length >= 3))];
  return all
    .map((p) => { const hay = fold(p.text); return { id: p.id, n: words.filter((w) => hay.includes(w)).length }; })
    .filter((x) => x.n >= Math.min(2, words.length))
    .sort((a, b) => b.n - a.n)
    .slice(0, SHOW)
    .map((x) => x.id);
}

/** One cited passage: a law section (the same card as the library), a common answer, or a support place. */
function Passage({ id, onRead }: { id: string; onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  if (id.startsWith('faq-')) {
    const f = FAQ.find((x) => `faq-${x.id}` === id);
    if (!f) return null;
    return (
      <li data-mate-passage={id} className="flex flex-col gap-2 rounded-input bg-paper p-4">
        <span className="font-display text-base font-semibold text-ink">{t(`law.faq.${f.id}.q`)}</span>
        <span className="text-base text-ink">{t(`law.faq.${f.id}.a`)}</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1">{f.refs.map((n) => <Source key={n} n={n} />)}</span>
        <FactMeta />
      </li>
    );
  }
  if (id.startsWith('support-')) {
    const w = SUPPORT.find((x) => `support-${x.id}` === id);
    if (!w) return null;
    return (
      <li data-mate-passage={id} className="flex flex-col gap-2 rounded-input bg-mint p-4">
        <span className="font-display text-base font-semibold text-ink">{t(`law.support.${w.id}.name`)}</span>
        <span className="text-base text-ink">{t(`law.support.${w.id}.role`)}</span>
        <Source n={w.ref} />
      </li>
    );
  }
  const act = ACTS.find((a) => a.sections.includes(id));
  if (!act) return null;
  return (
    <div data-mate-passage={id} className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-muted">{t(`law.acts.${act.id}.name`)}</span>
      <ul><LawSection id={id} /></ul>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <Source n={act.ref} />
        <button type="button" onClick={() => onRead(id)} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
          {t('law.sit.toLaw')}
          <ArrowRight aria-hidden size={16} />
        </button>
      </span>
    </div>
  );
}

/** The ask box, the optional AI switch and the answer with its sources. */
export function LawMate({ onRead }: { onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [text, setText] = useState('');
  const [offered, setOffered] = useState(false);
  const [ai, setAi] = useState(false); // never on by itself (no pre-ticked consent)
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);

  useEffect(() => {
    let live = true;
    void api.get<{ llm: boolean }>('/assist/info').then((r) => { if (live) setOffered(r.ok && r.data.llm); });
    return () => { live = false; };
  }, []);

  const ask = async (q: string) => {
    const question = q.trim().slice(0, MAX);
    if (!question || busy) return;
    setBusy(true);
    setReply(null);
    const r = await api.post<LawResult>('/assist/law', { text: question, lang, llm: offered && ai });
    if (r.ok && r.data.available && r.data.mode !== 'none') {
      const d = r.data;
      setReply(d.mode === 'llm' && !d.answerable ? { kind: 'none' } : { kind: 'answer', ids: d.ids.slice(0, SHOW), ai: d.mode === 'llm' ? d.answer : null, local: false });
    } else if (r.ok && !r.data.available) {
      setReply({ kind: 'none' }); // the server ran and found nothing close enough
    } else {
      const ids = localSearch(passages(t), question); // no server: plain word search on the phone
      setReply(ids.length ? { kind: 'answer', ids, ai: null, local: true } : { kind: 'none' });
    }
    setBusy(false);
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
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4 shadow-soft">
        <Field label={t('law.mate.label')} hint={t('law.mate.hint', { max: digits(String(MAX), lang) })}>
          {(c) => <TextArea {...c} value={text} maxLength={MAX} autoComplete="off" onChange={(e) => setText(e.target.value)} data-testid="mate-input" />}
        </Field>
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((id) => (
            <button key={id} type="button" onClick={() => { const q = t(`law.faq.${id}.q`); setText(q); void ask(q); }} className="min-h-11 rounded-full border border-line bg-paper px-3 py-1 text-left text-sm font-semibold text-ink hover:bg-primary-soft">
              {t(`law.faq.${id}.q`)}
            </button>
          ))}
        </div>
        {offered && <Toggle checked={ai} onCheckedChange={setAi} label={t('law.mate.ai')} description={t('law.mate.aiHint')} />}
        <button type="submit" disabled={busy || !text.trim()} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-input bg-primary px-5 font-semibold text-surface hover:bg-primary-hover disabled:opacity-60" data-testid="mate-ask">
          <Search aria-hidden size={18} />
          {t(busy ? 'law.mate.busy' : 'law.mate.ask')}
        </button>
      </form>

      <div aria-live="polite" data-testid="mate-reply">
        <AnimatePresence mode="wait" initial={false}>
          {reply?.kind === 'none' && (
            <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-card bg-primary-soft p-4 text-base text-ink" data-mate="none">
              {t('law.mate.none', { number: digits(AID, lang) })}
            </motion.p>
          )}
          {reply?.kind === 'answer' && (
            <motion.div key={reply.ids.join()} initial={{ opacity: 0, y: m.reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_DAWN } }} exit={{ opacity: 0 }} className="flex flex-col gap-3">
              {reply.ai && (
                <div className="flex flex-col gap-2 rounded-card border border-primary bg-surface p-4 shadow-soft" data-mate="ai">
                  <span className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles aria-hidden size={16} />{t('law.mate.aiLabel')}</span>
                  <p className="whitespace-pre-line text-base text-ink">{reply.ai}</p>
                  <FactMeta />
                </div>
              )}
              <p className="text-sm font-semibold text-muted">{t(reply.ai ? 'law.mate.cited' : reply.local ? 'law.mate.local' : 'law.mate.found')}</p>
              <div className="flex flex-col gap-3">
                {reply.ids.map((id) => <Passage key={id} id={id} onRead={onRead} />)}
              </div>
              <p className="text-sm text-muted">{t('law.mate.after', { number: digits(AID, lang) })}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
