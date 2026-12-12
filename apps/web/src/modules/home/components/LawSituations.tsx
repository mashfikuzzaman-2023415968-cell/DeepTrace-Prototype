// "Find guidance" in Know the law (Guided Clarity spec 6 and 7). Six kinds of situation instead of thirteen pills;
// picking one reveals its situations; picking a situation shows, in order: what it means (the reviewed-pending summary),
// what to do now (the existing first / before-you-go / also-helps steps), then the law in detail as expandable cards.
// Grouping and layout only: each situation keeps its id and its sections (law.ts sectionsFor), so the result is the same.
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Bot, ClipboardCheck, ExternalLink, Fingerprint, Gavel, HandHeart, HelpCircle, Images, MapPin,
  MessageSquareWarning, Phone, ShieldAlert, Users, type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, Toggle } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { actOf, CATEGORIES, categoryOf, sectionsFor, WITH_PENALTY, type CategoryId } from '../law';
import { ButtonLink } from './ButtonLink';
import { Disclosure, ExpandAll } from './Disclosure';
import { toggleIn } from '../sets';
import { FactMeta } from './LawActs';
import { useOptionalLawMate } from './LawMateContext';
import { Source } from './Source';

const AID = '16699';
const EMERGENCY = '999';
const ICON: Record<CategoryId, LucideIcon> = {
  threats: ShieldAlert, images: Images, harassment: MessageSquareWarning, identity: Fingerprint, reporting: Gavel, special: Users,
};
/** Soft card tints per kind (decorative; the label and icon carry the meaning). */
const TINT: Record<CategoryId, string> = {
  threats: 'bg-peach', images: 'bg-lilac', harassment: 'bg-porcelain', identity: 'bg-silver', reporting: 'bg-porcelain', special: 'bg-peach',
};

/** One situation option (a radio-like button). */
function Option({ id, on, onPick }: { id: string; on: boolean; onPick: (id: string) => void }) {
  const { t } = useTranslation('home');
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onPick(id)}
      className={cx('flex min-h-12 w-full items-center justify-between gap-3 rounded-input border px-4 py-2.5 text-left text-base font-semibold transition-colors', on ? 'border-primary bg-primary text-surface' : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-primary-soft')}
    >
      {t(`law.sit.${id}.label`)}
      <ArrowRight aria-hidden size={18} className={cx('shrink-0', on ? 'text-surface' : 'text-primary')} />
    </button>
  );
}

/** The result for one situation: summary, actions (first on phones, a sidebar on laptops), then the law. */
function Result({ sit, minor, onRead }: { sit: string; minor: boolean; onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const mate = useOptionalLawMate();
  const sections = sectionsFor(sit, minor);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const allOpen = open.size === sections.length;
  const steps = [
    { k: 'first', icon: MapPin, lead: true },
    { k: 'keep', icon: ClipboardCheck, lead: true },
    { k: 'also', icon: HandHeart, lead: false },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      {/* Level 1: immediate clarity. */}
      <div className="relative overflow-hidden rounded-panel border border-line bg-surface p-5 shadow-soft md:p-6">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-coral-thread" />
        <p className="text-sm font-semibold text-accent-ink">{t('law.gc.res.means')}</p>
        <p className="mt-1 max-w-app font-display text-xl font-semibold leading-snug text-primary md:text-2xl">{t(`law.sit.${sit}.lead`)}</p>
        <div className="mt-3"><FactMeta /></div>
        {minor && <p className="mt-4 max-w-app rounded-card bg-lilac p-4 text-base text-ink" data-testid="law-minor">{t('law.sit.minor.note')}</p>}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        {/* Level 2: what to do now. First in the DOM (phones read it before the law); a sticky sidebar on laptops. */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-28 lg:order-2" aria-labelledby={`now-${sit}`}>
          <h3 id={`now-${sit}`} className="font-display text-lg font-semibold text-ink">{t('law.gc.res.now')}</h3>
          <ol className="flex flex-col gap-2.5">
            {steps.map(({ k, icon: Icon, lead }) => (
              <li key={k} className={cx('flex gap-3 rounded-card p-4', lead ? 'bg-primary-soft' : 'border border-line bg-surface')}>
                <span aria-hidden className={cx('grid size-10 shrink-0 place-items-center rounded-full', lead ? 'bg-surface text-primary' : 'bg-lilac text-iris-ink')}><Icon size={20} /></span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-primary">{t(`law.sit.${k}`)}</span>
                  <span className="text-base text-ink">{t(`law.sit.${sit}.${k}`)}</span>
                </span>
              </li>
            ))}
          </ol>
          <a href={`tel:${EMERGENCY}`} className="flex min-h-11 items-center gap-2 rounded-input bg-warning-bg px-4 py-2 font-semibold text-ink" data-orb-avoid="">
            <Phone aria-hidden size={18} />
            {t('law.gc.res.danger', { number: digits(EMERGENCY, lang) })}
          </a>
          <div className="flex flex-col gap-2" data-orb-avoid="">
            <ButtonLink to="/app" block>{t('law.cta.plan')}</ButtonLink>
            <ButtonLink href={`tel:${AID}`} look="outline" block><Phone aria-hidden size={18} />{t('law.cta.aid', { number: digits(AID, lang) })}</ButtonLink>
            {mate && (
              <button type="button" onClick={mate.openPanel} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input px-4 font-semibold text-primary underline-offset-4 hover:underline">
                <Bot aria-hidden size={18} />
                {t('law.gc.askMate')}
              </button>
            )}
          </div>
        </aside>

        {/* Level 3: the law in detail, one expandable card per section. */}
        <div className="flex flex-col gap-3 lg:order-1">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><Gavel aria-hidden size={20} className="text-primary" />{t('law.gc.res.legal')}</h3>
              <p className="text-sm text-muted">{t('law.gc.res.legalHint')}</p>
            </div>
            <ExpandAll allOpen={allOpen} onOpen={() => setOpen(new Set(sections))} onClose={() => setOpen(new Set())} openLabel={t('law.gc.res.expandAll')} closeLabel={t('law.gc.res.collapseAll')} />
          </div>
          <ul className="flex flex-col gap-2.5">
            {sections.map((s) => {
              const act = actOf(s);
              return (
                <li key={s}>
                  <Disclosure
                    open={open.has(s)}
                    onToggle={() => setOpen((o) => toggleIn(o, s))}
                    data={{ 'data-sit-law': s }}
                    header={
                      <>
                        {act && <span className="text-sm font-semibold text-muted">{t(`law.acts.${act.id}.name`)}</span>}
                        <span className="font-display text-base font-semibold leading-snug text-ink md:text-lg">{t(`law.sec.${s}.name`)}</span>
                        <span className="flex flex-wrap gap-1.5 pt-0.5">
                          {act?.topics.slice(0, 2).map((tp) => <span key={tp} className="rounded-full bg-silver px-2.5 py-0.5 text-xs font-semibold text-iris-ink">{t(`law.acts.topics.${tp}`)}</span>)}
                          {WITH_PENALTY.has(s) && <span className="rounded-full bg-peach px-2.5 py-0.5 text-xs font-semibold text-accent-ink">{t('law.gc.res.penalty')}</span>}
                        </span>
                      </>
                    }
                  >
                    <FactMeta />
                    <div className="rounded-input bg-primary-soft p-3">
                      <p className="text-sm font-semibold text-primary">{t('law.acts.means')}</p>
                      <p className="text-base text-ink">{t(`law.sec.${s}.means`)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-muted">{t('law.acts.says')}</p>
                      <p className="text-base text-ink">{t(`law.sec.${s}.says`)}</p>
                    </div>
                    {WITH_PENALTY.has(s) && (
                      <p className="flex items-start gap-2 rounded-input bg-sun px-3 py-2 text-sm text-ink">
                        <Gavel aria-hidden size={16} className="mt-0.5 shrink-0" />
                        <span><strong>{t('law.acts.pen')}:</strong> {t(`law.sec.${s}.pen`)}</span>
                      </p>
                    )}
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-x-3">
                        {act && <Source n={act.ref} />}
                        {act?.url && (
                          <a href={act.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                            <ExternalLink aria-hidden size={15} />
                            {t('law.acts.official')}
                          </a>
                        )}
                      </span>
                      <button type="button" onClick={() => onRead(s)} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
                        {t('law.sit.toLaw')}
                        <ArrowRight aria-hidden size={16} />
                      </button>
                    </span>
                  </Disclosure>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** The selector and the result. The under-18 question stays visible above everything (never buried). */
export function LawSituations({ onRead }: { onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const m = useMotion();
  const [cat, setCat] = useState<CategoryId | 'all' | null>(null);
  const [sit, setSit] = useState<string | null>(null);
  const [minor, setMinor] = useState(false); // an age answer is never stored (CLAUDE.md): component state only
  const pickCat = (c: CategoryId) => {
    const only = CATEGORIES.find((x) => x.id === c)?.situations;
    setCat(c);
    setSit(only && only.length === 1 ? only[0] : null);
  };
  const back = () => { setSit(null); setCat(null); };
  const change = () => { setSit(null); setCat(sit ? categoryOf(sit) ?? null : null); };
  const fade = { initial: { opacity: 0, y: m.reduced ? 0 : 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: m.reduced ? 0.15 : 0.35, ease: EASE_DAWN } };
  const expand = m.reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 } };
  // On a phone the options open below all six cards: bring them into view when a kind is picked.
  useEffect(() => {
    if (!cat || sit) return;
    const id = window.setTimeout(() => document.getElementById('law-sit-options')?.scrollIntoView?.({ block: 'nearest', behavior: m.reduced ? 'auto' : 'smooth' }), 380);
    return () => window.clearTimeout(id);
  }, [cat, sit, m.reduced]);
  const list = cat === 'all' ? CATEGORIES : CATEGORIES.filter((c) => c.id === cat);

  return (
    <div className="flex flex-col gap-5">
      <Toggle checked={minor} onCheckedChange={setMinor} label={t('law.sit.minor.label')} description={t('law.sit.minor.hint')} className="max-w-app rounded-card border border-line bg-surface p-3" />

      <AnimatePresence mode="wait" initial={false}>
        {sit ? (
          <motion.div key={`r-${sit}-${minor}`} {...fade} data-situation={sit} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-silver px-4 py-3">
              <span className="flex min-w-0 flex-col">
                <span className="text-xs font-semibold text-muted">{t('law.gc.sit.selected')}</span>
                <span className="font-semibold text-ink">{t(`law.sit.${sit}.label`)}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={change} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-edge bg-surface px-4 text-sm font-semibold text-primary hover:bg-primary-soft">{t('law.gc.sit.change')}</button>
                <button type="button" onClick={back} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"><ArrowLeft aria-hidden size={16} />{t('law.gc.sit.back')}</button>
              </span>
            </div>
            <Result sit={sit} minor={minor} onRead={onRead} />
          </motion.div>
        ) : (
          <motion.div key="pick" {...fade} className="flex flex-col gap-4">
            <p className="font-semibold text-ink">{t('law.sit.pick')}</p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={t('law.gc.cat.label')} data-testid="law-situations">
              {CATEGORIES.map((c) => {
                const Icon = ICON[c.id];
                const on = cat === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-controls={on ? 'law-sit-options' : undefined} // only while its options panel exists (axe)
                      onClick={() => (on ? setCat(null) : pickCat(c.id))}
                      data-category={c.id}
                      className={cx('group flex h-full min-h-24 w-full items-start gap-3 rounded-card border p-4 text-left transition-[border-color,box-shadow,transform] duration-200 motion-safe:hover:-translate-y-0.5', on ? 'border-primary bg-surface shadow-lift ring-2 ring-primary/20' : 'border-line bg-surface shadow-soft hover:border-primary/40')}
                    >
                      <span aria-hidden className={cx('grid size-11 shrink-0 place-items-center rounded-input text-primary', TINT[c.id])}><Icon size={22} /></span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="font-display text-base font-semibold leading-snug text-ink md:text-lg">{t(`law.gc.cat.${c.id}.t`)}</span>
                        <span className="text-sm text-muted">{t(`law.gc.cat.${c.id}.b`)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <AnimatePresence initial={false}>
              {cat && (
                <motion.div key={cat} id="law-sit-options" {...expand} transition={{ duration: m.reduced ? 0.15 : 0.35, ease: EASE_DAWN }} className="overflow-hidden">
                  <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 shadow-soft md:p-5">
                    {cat === 'all' && <p className="text-sm text-muted">{t('law.gc.sit.allHint')}</p>}
                    {list.map((c) => (
                      <fieldset key={c.id} className="flex flex-col gap-2">
                        <legend className="mb-2 flex items-center gap-2 font-semibold text-ink">
                          {cat === 'all' ? t(`law.gc.cat.${c.id}.t`) : t('law.gc.sit.choose')}
                        </legend>
                        <div className="grid gap-2 md:grid-cols-2">
                          {c.situations.map((s) => <Option key={s} id={s} on={false} onPick={setSit} />)}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button type="button" onClick={() => setCat(cat === 'all' ? null : 'all')} aria-expanded={cat === 'all'} aria-controls={cat === 'all' ? 'law-sit-options' : undefined} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
                <HelpCircle aria-hidden size={18} />
                {t('law.gc.sit.notSure')}
              </button>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
