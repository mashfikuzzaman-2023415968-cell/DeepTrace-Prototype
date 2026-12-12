// "Get ready" tab of Know the law: what to have in hand before the police, PCSW or a lawyer. Ticks live only in this
// component's state; nothing is saved or sent (a shared phone shows nothing next time).
import { AnimatePresence, motion } from 'framer-motion';
import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, num } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { CHECKLIST } from '../law';
import { ButtonLink } from './ButtonLink';
import { Source } from './Source';

/** The checklist with a progress bar that fills as items are ticked. */
export function LawReady() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [done, setDone] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setDone((d) => { const n = new Set(d); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const share = done.size / CHECKLIST.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.ready.title')}</h3>
        <p className="text-base text-muted">{t('law.ready.intro')}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-card bg-surface p-4 shadow-soft">
        <p className="font-semibold text-ink" aria-live="polite" data-testid="ready-progress">
          {t('law.ready.progress', { done: num(done.size, lang), total: num(CHECKLIST.length, lang) })}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-primary-soft">
          <motion.div className="h-full origin-left rounded-full bg-primary" initial={false} animate={{ scaleX: share }} transition={{ duration: m.reduced ? 0 : 0.5, ease: EASE_DAWN }} />
        </div>
      </div>
      <ul className="grid gap-2 lg:grid-cols-2">
        {CHECKLIST.map(({ id, ref }) => {
          const on = done.has(id);
          return (
            <li key={id}>
              <label className={cx('flex min-h-14 cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors', on ? 'border-primary bg-mint' : 'border-line bg-surface hover:bg-primary-soft')}>
                <input type="checkbox" checked={on} onChange={() => toggle(id)} className="peer sr-only" data-ready={id} />
                <span aria-hidden className={cx('mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2', on ? 'border-primary bg-primary text-surface' : 'border-edge bg-surface')}>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span key="tick" initial={{ scale: m.reduced ? 1 : 0 }} animate={{ scale: 1 }} exit={{ scale: m.reduced ? 1 : 0 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.3 }}>
                        <Check size={16} strokeWidth={3} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-base text-ink">{t(`law.ready.${id}`)}</span>
                  <Source n={ref} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">{t('law.ready.private')}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <ButtonLink to="/app">{t('law.ready.pack')}</ButtonLink>
        {done.size > 0 && (
          <button type="button" onClick={() => setDone(new Set())} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-edge bg-surface px-5 font-semibold text-primary hover:bg-primary-soft">
            <RotateCcw aria-hidden size={16} />
            {t('law.ready.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
