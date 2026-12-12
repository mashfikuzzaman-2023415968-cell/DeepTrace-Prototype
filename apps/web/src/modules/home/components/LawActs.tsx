// "The laws" tab of Know the law: ten instruments, each opening to its sections (what it says, what it means for you,
// the penalty where the proposal gives one), with search in either language and a topic filter. Proposal 9.1.
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, ChevronDown, ExternalLink, Gavel, Scale, Search, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, Field, num, StatusBadge, TextInput, type BadgeTone } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { ACTS, actOf, matches, TOPICS, WITH_PENALTY, type ActStatus, type Topic } from '../law';
import { Disclosure, ExpandAll } from './Disclosure';
import { toggleIn } from '../sets';
import { Source } from './Source';

const TONE: Record<ActStatus, BadgeTone> = { act: 'success', ordinance: 'info', guideline: 'neutral', verify: 'warn' };

/** A pill that slides between options (framer `layoutId`); reduced motion simply swaps it. */
export function Pill({ group, on, onClick, children }: { group: string; on: boolean; onClick: () => void; children: string }) {
  const m = useMotion();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx('relative min-h-11 rounded-full border px-4 py-2 text-left font-ui text-sm font-semibold transition-colors', on ? 'border-primary' : 'border-edge bg-surface hover:bg-primary-soft')}
    >
      {on && (
        <motion.span
          aria-hidden
          layoutId={m.reduced ? undefined : group}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
          className="absolute inset-0 rounded-full bg-primary"
        />
      )}
      <span className={cx('relative', on ? 'text-surface' : 'text-ink')}>{children}</span>
    </button>
  );
}

/** "Checked: December 2026" and "Lawyer review pending", shown on every fact (proposal 26: texts read Dec 2026). */
export function FactMeta() {
  const { t } = useTranslation('home');
  return (
    <span className="flex flex-wrap gap-2">
      <StatusBadge tone="info" icon={<CalendarCheck aria-hidden size={14} />}>{t('law.checked')}</StatusBadge>
      <StatusBadge tone="warn" icon={<UserCheck aria-hidden size={14} />}>{t('law.review')}</StatusBadge>
    </span>
  );
}

/** One section as an expandable card (Guided Clarity spec 8): name and penalty flag always visible; what it says, what it
 *  means, the penalty and the checked/review status inside. `focus` rings it when reached from a situation or answer. */
export function LawSection({ id, focus, open, onToggle }: { id: string; focus?: boolean; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation('home');
  return (
    <li id={`law-sec-${id}`} data-law-section={id} className={cx('scroll-mt-28 rounded-card', focus && 'ring-2 ring-primary ring-offset-2')}>
      <Disclosure
        open={open}
        onToggle={onToggle}
        level={4}
        tone="paper"
        header={
          <>
            <span className="font-display text-base font-semibold leading-snug text-ink md:text-lg">{t(`law.sec.${id}.name`)}</span>
            {WITH_PENALTY.has(id) && <span className="self-start rounded-full bg-peach px-2.5 py-0.5 text-xs font-semibold text-accent-ink">{t('law.gc.res.penalty')}</span>}
          </>
        }
      >
        <FactMeta />
        {WITH_PENALTY.has(id) && (
          <p className="flex items-start gap-2 rounded-input bg-sun px-3 py-2 text-sm text-ink">
            <Gavel aria-hidden size={16} className="mt-0.5 shrink-0" />
            <span><strong>{t('law.acts.pen')}:</strong> {t(`law.sec.${id}.pen`)}</span>
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-muted">{t('law.acts.says')}</p>
            <p className="text-base text-ink">{t(`law.sec.${id}.says`)}</p>
          </div>
          <div className="rounded-input bg-primary-soft p-3">
            <p className="text-sm font-semibold text-primary">{t('law.acts.means')}</p>
            <p className="text-base text-ink">{t(`law.sec.${id}.means`)}</p>
          </div>
        </div>
      </Disclosure>
    </li>
  );
}

/** The library. `focus` (a section id) opens its act and scrolls to it. */
export function LawActs({ focus }: { focus: string | null }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState<Topic | 'all'>('all');
  const [open, setOpen] = useState<Set<string>>(() => new Set([focus ? actOf(focus)?.id ?? 'csa' : 'csa']));
  const [secOpen, setSecOpen] = useState<Set<string>>(() => new Set(focus ? [focus] : []));

  // A new focus (from a situation, an answer or Law-Mate) opens its act and section (state adjusted during render).
  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focus) {
      setOpen((o) => new Set([...o, actOf(focus)?.id ?? 'csa']));
      setSecOpen((o) => new Set([...o, focus]));
    }
  }
  useEffect(() => {
    if (focus) document.getElementById(`law-sec-${focus}`)?.scrollIntoView({ block: 'center', behavior: m.reduced ? 'auto' : 'smooth' });
  }, [focus, m.reduced]);

  const searching = q.trim() !== '';
  const text = (s: string) => ['name', 'says', 'means', ...(WITH_PENALTY.has(s) ? ['pen'] : [])].map((k) => t(`law.sec.${s}.${k}`)).join(' ');
  const shown = ACTS.filter((a) => topic === 'all' || a.topics.includes(topic))
    .map((a) => {
      const whole = matches(`${t(`law.acts.${a.id}.name`)} ${t(`law.acts.${a.id}.meta`)}`, q);
      return { a, secs: whole ? a.sections : a.sections.filter((s) => matches(text(s), q)) };
    })
    .filter((x) => x.secs.length > 0);
  const total = shown.reduce((n, x) => n + x.secs.length, 0);
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const reveal = m.reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 } };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Field label={t('law.acts.search')}>
          {(c) => (
            <div className="relative">
              <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <TextInput {...c} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('law.acts.ph')} className="pl-10" data-testid="law-search" />
            </div>
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Pill group="law-topic" on={topic === 'all'} onClick={() => setTopic('all')}>{t('law.acts.all')}</Pill>
          {TOPICS.map((tp) => (
            <Pill key={tp} group="law-topic" on={topic === tp} onClick={() => setTopic(tp)}>{t(`law.acts.topics.${tp}`)}</Pill>
          ))}
        </div>
        <p aria-live="polite" className="text-sm text-muted" data-testid="law-count">
          {total === 0 ? t('law.acts.empty') : t(searching ? 'law.acts.found' : 'law.acts.count', { count: total, n: num(total, lang) })}
        </p>
        {searching && total === 0 && (
          <button type="button" onClick={() => setQ('')} className="min-h-11 self-start font-semibold text-primary underline underline-offset-4">{t('law.acts.clear')}</button>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {shown.map(({ a, secs }) => {
          const isOpen = searching || open.has(a.id);
          return (
            <motion.li key={a.id} layout={m.reduced ? false : 'position'} data-act={a.id} className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`law-act-${a.id}`}
                  onClick={() => toggle(a.id)}
                  disabled={searching}
                  className="flex min-h-11 w-full items-start gap-3 p-4 text-left md:p-5"
                >
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-input bg-primary-soft text-primary"><Scale size={22} /></span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{t(`law.acts.${a.id}.name`)}</span>
                    <span className="text-sm text-muted">{t(`law.acts.${a.id}.meta`)}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge tone={TONE[a.status]}>{t(`law.acts.status.${a.status}`)}</StatusBadge>
                      <span className="text-sm text-muted">{t('law.acts.count', { count: a.sections.length, n: num(a.sections.length, lang) })}</span>
                    </span>
                  </span>
                  {!searching && <ChevronDown aria-hidden size={22} className={cx('mt-3 shrink-0 text-primary transition-transform duration-300', isOpen && 'rotate-180')} />}
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div key="body" id={`law-act-${a.id}`} {...reveal} transition={{ duration: m.reduced ? 0.2 : 0.35, ease: EASE_DAWN }} className="overflow-hidden">
                    <div className="flex justify-end border-t border-line px-4 pt-3 md:px-5">
                      <ExpandAll
                        allOpen={secs.every((x) => searching || secOpen.has(x))}
                        onOpen={() => setSecOpen((o) => new Set([...o, ...secs]))}
                        onClose={() => setSecOpen((o) => new Set([...o].filter((x) => !secs.includes(x))))}
                        openLabel={t('law.gc.res.expandAll')}
                        closeLabel={t('law.gc.res.collapseAll')}
                      />
                    </div>
                    <ul className="flex flex-col gap-2.5 p-4 md:p-5">
                      {secs.map((s) => <LawSection key={s} id={s} focus={s === focus} open={searching || secOpen.has(s)} onToggle={() => setSecOpen((o) => toggleIn(o, s))} />)}
                    </ul>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 md:px-5">
                      <Source n={a.ref} />
                      {a.url && (
                        <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
                          <ExternalLink aria-hidden size={16} />
                          {t('law.acts.official')}
                        </a>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
