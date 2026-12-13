// "Complaint to verdict" in Know the law (Guided Clarity spec 9): the Cyber Suraksha Act steps on a vertical timeline
// joined by the coral thread. Each step shows its heading, section and plain description; "Good to know" opens the
// existing notes that belong to it (who may file and what to do if the thana refuses, the other law's timings, the
// tribunals' backlog). The honest evidence steps and the law's limits follow as expandable panels. No new law text.
import { motion, type Variants } from 'framer-motion';
import { CircleAlert, GitBranch, Info, Landmark } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { EVIDENCE, LIMITS, STEPS } from '../law';
import { Disclosure } from './Disclosure';
import { toggleIn } from '../sets';
import { Source } from './Source';

/** Notes already in Know the law that belong to each step: [i18n key, source n]. `branch` marks a conditional route. */
const DETAILS: Record<string, { k: string; n: number; branch?: boolean }[]> = {
  file: [{ k: 'law.ready.helper', n: 3, branch: true }, { k: 'law.ready.refusal', n: 3, branch: true }],
  investigate: [{ k: 'law.court.pca', n: 4, branch: true }],
  trial: [{ k: 'law.court.tribunals', n: 14 }],
  compensation: [],
};

const item: Variants = { hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE_DAWN } } };

/** The timeline and the two panels. */
export function LawCourt() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen((o) => toggleIn(o, id));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.court.title')}</h3>
        <p className="flex max-w-app items-start gap-2 text-sm text-muted"><Info aria-hidden size={16} className="mt-0.5 shrink-0 text-iris-ink" />{t('law.gc.court.lead')}</p>
      </div>

      <motion.ol
        className="relative flex max-w-3xl flex-col gap-4"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: m.reduced ? 0 : 0.18 } } }}
        data-testid="law-timeline"
      >
        {/* The coral thread joining the steps; it draws down once as the timeline scrolls in. */}
        <motion.span
          aria-hidden
          className="absolute bottom-6 left-[18px] top-6 w-1 origin-top rounded-full bg-coral-thread"
          variants={m.reduced ? { hidden: { scaleY: 1 }, show: { scaleY: 1 } } : { hidden: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 1.4, ease: EASE_DAWN } } }}
        />
        {STEPS.map((s, i) => {
          const details = DETAILS[s] ?? [];
          return (
            <motion.li key={s} variants={m.reduced ? m.stagger : item} className="relative flex gap-4" data-step={s}>
              <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-surface ring-4 ring-paper">{num(i + 1, lang)}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-soft">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`law.court.${s}.s`)}</span>
                  <span className="font-display text-lg font-semibold text-ink">{t(`law.court.${s}.t`)}</span>
                </span>
                <p className="text-base text-ink">{t(`law.court.${s}.b`)}</p>
                <Source n={3} />
                {details.length > 0 && (
                  <Disclosure
                    open={open.has(s)}
                    onToggle={() => toggle(s)}
                    level={4}
                    tone="paper"
                    className="mt-1"
                    header={<span className="text-sm font-semibold text-primary">{t('law.gc.court.more')}</span>}
                  >
                    <ul className="flex flex-col gap-2.5">
                      {details.map((d) => (
                        <li key={d.k} className="flex gap-2.5">
                          {d.branch ? <GitBranch aria-hidden size={16} className="mt-1 shrink-0 text-accent-ink" /> : <Info aria-hidden size={16} className="mt-1 shrink-0 text-iris-ink" />}
                          <span className="flex flex-col gap-0.5">
                            <span className="text-base text-ink">{t(d.k)}</span>
                            <Source n={d.n} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Disclosure>
                )}
              </div>
            </motion.li>
          );
        })}
      </motion.ol>

      <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
        <Disclosure
          open={open.has('evidence')}
          onToggle={() => toggle('evidence')}
          header={<span className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><Landmark aria-hidden size={20} className="text-primary" />{t('law.court.evTitle')}</span>}
        >
          <ol className="flex flex-col gap-3">
            {EVIDENCE.map((e, i) => (
              <li key={e} className="flex gap-3">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-primary">{num(i + 1, lang)}</span>
                <span className="text-base text-ink">{t(`law.court.${e}`)}</span>
              </li>
            ))}
          </ol>
          <Source n={5} />
        </Disclosure>
        <Disclosure
          open={open.has('limits')}
          onToggle={() => toggle('limits')}
          header={<span className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><CircleAlert aria-hidden size={20} className="text-accent-ink" />{t('law.court.limitsTitle')}</span>}
        >
          <ul className="flex flex-col gap-2.5">
            {LIMITS.map((l) => <li key={l} className="rounded-input bg-warning-bg p-3 text-base text-ink">{t(`law.court.${l}`)}</li>)}
          </ul>
          <span className="flex flex-wrap gap-x-3"><Source n={3} /><Source n={7} /></span>
        </Disclosure>
      </div>
    </div>
  );
}
