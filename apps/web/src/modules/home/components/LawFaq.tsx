// "Questions" tab of Know the law: common questions answered as a chat thread. The answers are fixed text from proposal
// section 9 (no AI writes them), each with its sources, checked date and review status, and a link to the law itself.
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookCheck, MessageCircleQuestion } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, num } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { FAQ } from '../law';
import { FactMeta } from './LawActs';
import { Source } from './Source';

const TYPING_MS = 650;
/** How many questions stay in the thread; older ones scroll away. */
const KEEP = 5;

/** The question list and the chat. `onRead` opens a law section; `onTab` switches tab. */
export function LawFaq({ onRead, onTab }: { onRead: (section: string) => void; onTab: (tab: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [thread, setThread] = useState<string[]>([FAQ[0].id]);
  const [typing, setTyping] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const last = thread[thread.length - 1];

  useEffect(() => {
    if (!typing) return;
    const id = window.setTimeout(() => setTyping(false), m.reduced ? 0 : TYPING_MS);
    return () => window.clearTimeout(id);
  }, [typing, m.reduced]);
  // Keep the newest message in view inside the chat box, without moving the page.
  useEffect(() => {
    const el = box.current;
    el?.scrollTo?.({ top: el.scrollHeight, behavior: m.reduced ? 'auto' : 'smooth' });
  }, [thread, typing, m.reduced]);

  const ask = (id: string) => {
    if (id === last) return;
    setThread((th) => [...th.filter((x) => x !== id), id].slice(-KEEP));
    setTyping(true);
  };
  const next = FAQ[(FAQ.findIndex((f) => f.id === last) + 1) % FAQ.length].id;
  const asked = FAQ.findIndex((f) => f.id === last) + 1;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.faq.title')}</h3>
        <p className="text-sm font-semibold text-muted">{t('law.faq.pick')}</p>
        <ul className="flex flex-col gap-2" data-testid="faq-questions">
          {FAQ.map((f) => {
            const on = f.id === last;
            return (
              <li key={f.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => ask(f.id)}
                  className={cx('flex min-h-11 w-full items-start gap-2 rounded-input border px-3 py-2 text-left text-sm font-semibold transition-colors', on ? 'border-primary bg-primary text-surface' : 'border-line bg-surface text-ink hover:bg-primary-soft')}
                >
                  <MessageCircleQuestion aria-hidden size={18} className={cx('mt-0.5 shrink-0', on ? 'text-surface' : 'text-primary')} />
                  {t(`law.faq.${f.id}.q`)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col overflow-hidden rounded-panel border border-line bg-primary-soft shadow-soft">
        <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-primary text-surface"><BookCheck size={20} /></span>
          <span className="flex flex-col">
            <span className="font-semibold text-ink">{t('law.faq.bot')}</span>
            <span className="text-sm text-muted">{t('law.faq.botSub')}</span>
          </span>
        </div>
        <div ref={box} aria-live="polite" className="flex max-h-[34rem] min-h-80 flex-1 flex-col gap-4 overflow-y-auto p-4" data-testid="faq-thread">
          <AnimatePresence initial={false}>
            {thread.map((id) => {
              const f = FAQ.find((x) => x.id === id) ?? FAQ[0];
              const pending = typing && id === last;
              return (
                <motion.div key={id} layout={m.reduced ? false : 'position'} initial={{ opacity: 0, y: m.reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_DAWN }} className="flex flex-col gap-2">
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs font-semibold text-muted">{t('law.faq.you')}</span>
                    <p className="max-w-[85%] rounded-card rounded-br-md bg-primary px-4 py-2 text-base text-surface">{t(`law.faq.${id}.q`)}</p>
                  </div>
                  {pending ? (
                    <span aria-label={t('law.faq.bot')} className="flex w-16 justify-center gap-1 rounded-card rounded-bl-md bg-surface px-3 py-3">
                      {[0, 1, 2].map((d) => <span key={d} className="size-2 rounded-full bg-muted motion-safe:animate-pulse" style={{ animationDelay: `${d * 150}ms` }} />)}
                    </span>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex max-w-[92%] flex-col gap-2 rounded-card rounded-bl-md bg-surface p-4 shadow-soft" data-faq-answer={id}>
                      <p className="text-base text-ink">{t(`law.faq.${id}.a`)}</p>
                      <span className="flex flex-wrap gap-x-3 gap-y-1">{f.refs.map((n) => <Source key={n} n={n} />)}</span>
                      <FactMeta />
                      {(f.section || f.tab) && (
                        <button
                          type="button"
                          onClick={() => (f.section ? onRead(f.section) : onTab(f.tab ?? 'who'))}
                          className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {t(f.section ? 'law.faq.toLaw' : 'law.faq.toWho')}
                          <ArrowRight aria-hidden size={16} />
                        </button>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2">
          <span className="text-sm text-muted">{t('law.faq.count', { n: num(asked, lang), total: num(FAQ.length, lang) })}</span>
          <button type="button" onClick={() => ask(next)} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-edge px-4 font-semibold text-primary hover:bg-primary-soft">
            {t('law.faq.next')}
            <ArrowRight aria-hidden size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
