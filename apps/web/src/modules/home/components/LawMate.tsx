// Law-Mate's chat, shown in the Guardian Orb's panel (Guided Clarity spec 13 to 15). The server finds the closest
// passages of Know the law by meaning (no AI writing). Only if the person switches the AI on does Claude write a short
// answer, from those same texts; the server rejects an answer that cites nothing. Without the server, a plain word
// search over the same texts runs on the phone. Suggested questions are local text: tapping one only fills the box.
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Phone, RefreshCw, Send, Sparkles, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Toggle } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { MAX, SHOW, view, type Card, type Reply } from '../lawmate';
import { FactMeta } from './LawActs';
import { useLawMate } from './LawMateContext';
import { Source } from './Source';

const AID = '16699';
const EMERGENCY = '999';
/** Suggested questions: four of the fixed Questions (local, predefined text). */
const STARTERS = ['threat', 'police', 'ai', 'evidence'];

/** One source card: title, body, sources, and where it leads (a law section or a phone number). */
function Passage({ id, card }: { id: string; card?: Card }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const mate = useLawMate();
  const v = view(id, t) ?? (card && { title: card.title, body: card.body ?? card.steps?.join(' ') ?? '', refs: [], tel: card.tel ?? undefined });
  const [full, setFull] = useState(false);
  if (!v) return null;
  return (
    <li data-mate-passage={id} className="flex flex-col gap-1.5 rounded-input border border-line bg-surface p-3">
      <span className="font-display text-[15px] font-semibold leading-snug text-ink">{v.title}</span>
      <button type="button" onClick={() => setFull((f) => !f)} aria-expanded={full} className="text-left text-sm text-ink">
        <span className={full ? '' : 'line-clamp-3'}>{v.body}</span>
      </button>
      <span className="flex flex-wrap items-center justify-between gap-x-2">
        <span className="flex flex-wrap gap-x-3">{v.refs.map((n) => <Source key={n} n={n} className="text-xs" />)}{!v.refs.length && card?.source && <span className="text-xs text-muted">{card.source}</span>}</span>
        {v.tel ? (
          <a href={`tel:${v.tel}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
            <Phone aria-hidden size={15} />
            {digits(v.tel, lang)}
          </a>
        ) : v.section && mate.canRead ? (
          <button type="button" onClick={() => mate.read(v.section as string)} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {t('law.sit.toLaw')}
            <ArrowRight aria-hidden size={15} />
          </button>
        ) : null}
      </span>
    </li>
  );
}

/** Law-Mate's reply: the AI answer (if any), its sources a few at a time, and honest notes on how it was found. */
function Answer({ reply, onRetry }: { reply: Reply; onRetry: () => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const mate = useLawMate();
  const [all, setAll] = useState(false);
  const retry = reply.why && (
    <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full border border-edge px-3 text-sm font-semibold text-primary hover:bg-primary-soft">
      <RefreshCw aria-hidden size={14} />
      {t('law.gc.mate.retry')}
    </button>
  );
  if (reply.kind === 'none') {
    return (
      <div className="flex max-w-[94%] flex-col gap-2 rounded-card rounded-bl-md border border-line bg-surface p-3.5" data-mate="none">
        {reply.why === 'offline' && <p className="flex items-start gap-2 text-sm text-muted"><WifiOff aria-hidden size={15} className="mt-0.5 shrink-0" />{t(mate.inApp ? 'law.gc.app.offline' : 'law.gc.mate.offline')}</p>}
        <p className="text-[15px] text-ink">{t('law.mate.none', { number: digits(AID, lang) })}</p>
        {retry}
      </div>
    );
  }
  const shown = all ? reply.ids : reply.ids.slice(0, SHOW);
  return (
    <div className="flex max-w-[96%] flex-col gap-2.5 rounded-card rounded-bl-md bg-porcelain/70 p-3.5">
      {reply.ai && (
        <div className="flex flex-col gap-2 rounded-input bg-surface p-3" data-mate="ai">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-iris-ink"><Sparkles aria-hidden size={14} />{t('law.mate.aiLabel')}</span>
          <p className="whitespace-pre-line text-[15px] text-ink">{reply.ai}</p>
          <FactMeta />
        </div>
      )}
      {reply.why === 'offline' && <p className="flex items-start gap-2 text-sm text-muted"><WifiOff aria-hidden size={15} className="mt-0.5 shrink-0" />{t(mate.inApp ? 'law.gc.app.offline' : 'law.gc.mate.offline')}</p>}
      <p className="text-sm font-semibold text-muted">{t(reply.ai ? 'law.mate.cited' : reply.local ? 'law.mate.local' : 'law.mate.found')}</p>
      <ul className="flex flex-col gap-2">{shown.map((id) => <Passage key={id} id={id} card={reply.cards?.find((c) => c.id === id)} />)}</ul>
      {reply.ids.length > SHOW && !all && (
        <button type="button" onClick={() => setAll(true)} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
          <ChevronDown aria-hidden size={15} />
          {t('law.mate.more', { n: digits(String(reply.ids.length - SHOW), lang) })}
        </button>
      )}
      {retry}
    </div>
  );
}

/** The chat body: welcome and suggestions, thread, consent, composer. The header (avatar, name, close) is the panel's. */
export function LawMateChat({ autoFocus }: { autoFocus?: boolean }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const mate = useLawMate();
  const { turns, busy, text, setText } = mate;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  // Keep the newest message in view inside the thread, without moving the page.
  useEffect(() => {
    const el = box.current;
    if (turns.length) el?.scrollTo?.({ top: el.scrollHeight, behavior: m.reduced ? 'auto' : 'smooth' }); // empty: keep the welcome in view
  }, [turns, m.reduced]);
  useEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }); }, [autoFocus]);
  // One short announcement per answer for screen readers; the thread itself is not a live region (no noise).
  const answered = turns.filter((x) => x.reply).length;
  // The text alternates a trailing no-break space so the same words are announced again for each new answer.
  const said = answered ? `${t('law.gc.mate.answered')}${answered % 2 ? '' : '\u00a0'}` : '';

  const submit = (e: FormEvent) => { e.preventDefault(); void mate.ask(text); };
  const suggest = (q: string) => { setText(q); input.current?.focus(); };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={box} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4" data-testid="mate-reply">
        <p className="flex items-start gap-2 rounded-input bg-warning-bg px-3 py-2 text-sm text-ink">
          <Phone aria-hidden size={15} className="mt-0.5 shrink-0" />
          <span>{t('law.mate.emergency', { number: digits(EMERGENCY, lang) })}</span>
        </p>
        {turns.length === 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink">{t(mate.inApp ? 'law.gc.app.welcome' : 'law.gc.mate.welcome')}</p>
            <p className="text-sm text-muted">{t('law.gc.mate.suggest')}</p>
            <ul className="flex flex-col gap-2" data-testid="mate-suggestions">
              {STARTERS.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => suggest(t(`law.faq.${id}.q`))} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-input border border-line bg-surface px-3 py-2 text-left text-sm font-semibold text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft">
                    {t(`law.faq.${id}.q`)}
                    <ArrowRight aria-hidden size={15} className="shrink-0 text-primary" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <AnimatePresence initial={false}>
          {turns.map((x) => (
            <motion.div key={x.id} initial={{ opacity: 0, y: m.reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28, ease: EASE_DAWN }} className="flex flex-col gap-2">
              <div className="flex flex-col items-end gap-1">
                <span className="text-xs font-semibold text-muted">{t('law.faq.you')}</span>
                <p className="max-w-[86%] rounded-card rounded-br-md bg-primary px-3.5 py-2 text-[15px] text-surface">{x.q}</p>
              </div>
              {x.reply ? <Answer reply={x.reply} onRetry={() => mate.retry(x.id)} /> : (
                <span role="status" aria-label={t('law.mate.busy')} className="flex w-16 justify-center gap-1 rounded-card rounded-bl-md bg-porcelain/70 px-3 py-3">
                  {[0, 1, 2].map((d) => <span key={d} className="size-2 rounded-full bg-iris motion-safe:animate-pulse" style={{ animationDelay: `${d * 150}ms` }} />)}
                </span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {turns.length > 0 && <p className="text-xs text-muted">{t('law.mate.after', { number: digits(AID, lang) })}</p>}
      </div>
      <p aria-live="polite" className="sr-only">{said}</p>

      <form onSubmit={submit} className="flex flex-col gap-2.5 border-t border-line bg-surface px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
        {mate.offered && (
          <Toggle checked={mate.ai} onCheckedChange={mate.setAi} label={t('law.mate.ai')} description={t(mate.inApp ? 'law.gc.app.aiHint' : 'law.mate.aiHint')} className="rounded-input bg-lilac/60 p-2.5" />
        )}
        <label htmlFor="mate-input" className="text-sm font-semibold text-ink">{t(turns.length ? 'law.mate.followUp' : 'law.mate.label')}</label>
        <textarea
          id="mate-input"
          ref={input}
          value={text}
          maxLength={MAX}
          autoComplete="off"
          rows={2}
          aria-describedby="mate-hint"
          className="min-h-14 w-full resize-none rounded-input border border-edge bg-surface px-3 py-2 font-ui text-base text-ink"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void mate.ask(text); } }}
          data-testid="mate-input"
        />
        <div className="flex items-start justify-between gap-3">
          <p id="mate-hint" className="text-xs text-muted">
            {t('law.mate.hint', { max: digits(String(MAX), lang) })} {t(mate.inApp ? 'law.gc.app.sent' : 'law.gc.mate.sent')}
          </p>
          <span className="shrink-0 text-xs tabular-nums text-muted">{t('law.gc.mate.chars', { n: digits(String(text.length), lang), max: digits(String(MAX), lang) })}</span>
        </div>
        <button type="submit" disabled={busy || !text.trim()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input bg-primary px-5 font-semibold text-surface transition-colors hover:bg-primary-hover disabled:opacity-60" data-testid="mate-ask">
          <Send aria-hidden size={17} />
          {t(busy ? 'law.mate.busy' : 'law.mate.ask')}
        </button>
      </form>
    </div>
  );
}
