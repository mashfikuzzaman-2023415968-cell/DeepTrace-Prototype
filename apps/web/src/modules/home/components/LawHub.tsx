// Section 8, "Know the law" (proposal section 9): a trust strip, then four ways in: your situation (9.2, 9.3), the
// laws section by section (9.1), complaint to verdict with the honest evidence steps (9.1, 9.5), and who does what
// (9.4). Every fact is the proposal's, with its [n]; nothing here is legal advice.
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
  ArrowRight, BookOpenCheck, CircleAlert, ClipboardCheck, Compass, ExternalLink, Gavel, HandHeart, Info, Landmark,
  Bot, Library, ListChecks, MapPin, MessagesSquare, Phone, Quote, RefreshCw, ShieldPlus, UserCheck, Users,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { num, Tabs, Toggle } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { actOf, EVIDENCE, LIMITS, SITUATIONS, STEPS, SUPPORT, WHO, WITH_PENALTY } from '../law';
import { ButtonLink } from './ButtonLink';
import { FactMeta, LawActs, Pill } from './LawActs';
import { LawDraft } from './LawDraft';
import { LawFaq } from './LawFaq';
import { LawMate } from './LawMate';
import { LawReady } from './LawReady';
import { Section } from './Section';
import { Source } from './Source';

const AID = '16699';
const TRUST = [
  { id: 'primary', icon: BookOpenCheck, tint: 'bg-mint' },
  { id: 'sourced', icon: Quote, tint: 'bg-primary-soft' },
  { id: 'review', icon: UserCheck, tint: 'bg-peach' },
  { id: 'info', icon: Info, tint: 'bg-sun' },
] as const;

/** Children of a `stagger` parent: fade up 12 px. */
const item: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_DAWN } } };

/** A list whose items arrive one after another when it scrolls into view (a plain fade with reduced motion). */
function Stagger({ as = 'ul', className, children }: { as?: 'ul' | 'ol' | 'div'; className?: string; children: ReactNode }) {
  const m = useMotion();
  const Tag = motion[as];
  return (
    <Tag className={className} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} variants={m.reduced ? m.stagger : { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
      {children}
    </Tag>
  );
}

/** One staggered child. */
function Item({ as = 'li', className, children, ...rest }: { as?: 'li' | 'div'; className?: string; children: ReactNode } & Record<`data-${string}`, string>) {
  const m = useMotion();
  const Tag = motion[as];
  return <Tag className={className} variants={m.reduced ? undefined : item} {...m.lift} {...rest}>{children}</Tag>;
}

/** Tab 1: pick the closest situation; the laws that apply, where to go first, what also helps, what to keep. */
function Situations({ onRead }: { onRead: (section: string) => void }) {
  const { t } = useTranslation('home');
  const m = useMotion();
  const [sit, setSit] = useState(SITUATIONS[0].id);
  const [minor, setMinor] = useState(false); // an age answer is never stored (CLAUDE.md): component state only
  const cur = SITUATIONS.find((s) => s.id === sit) ?? SITUATIONS[0];
  const sections = minor ? [...new Set([...cur.sections, 'pca-8-6', 'child-privacy'])] : cur.sections;
  const steps = [
    { k: 'first', icon: MapPin },
    { k: 'also', icon: HandHeart },
    { k: 'keep', icon: ClipboardCheck },
  ] as const;
  return (
    <div className="flex flex-col gap-5">
      <p className="font-semibold text-ink">{t('law.sit.pick')}</p>
      <div className="flex flex-wrap gap-2" data-testid="law-situations">
        {SITUATIONS.map((s) => (
          <Pill key={s.id} group="law-sit" on={s.id === sit} onClick={() => setSit(s.id)}>{t(`law.sit.${s.id}.label`)}</Pill>
        ))}
      </div>
      <Toggle checked={minor} onCheckedChange={setMinor} label={t('law.sit.minor.label')} description={t('law.sit.minor.hint')} className="max-w-app rounded-card border border-line bg-surface p-3" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${cur.id}-${minor}`}
          data-situation={cur.id}
          initial={{ opacity: 0, y: m.reduced ? 0 : 14 }}
          animate={{ opacity: 1, y: 0, transition: { duration: m.reduced ? 0.2 : 0.4, ease: EASE_DAWN } }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className="flex flex-col gap-4"
        >
          <p className="max-w-app font-display text-xl font-semibold leading-snug text-primary md:text-2xl">{t(`law.sit.${cur.id}.lead`)}</p>
          {minor && <p className="max-w-app rounded-card bg-sun p-4 text-base text-ink" data-testid="law-minor">{t('law.sit.minor.note')}</p>}
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <div className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><Gavel aria-hidden size={20} className="text-primary" />{t('law.sit.laws')}</h3>
              <ul className="flex flex-col gap-3">
                {sections.map((s, i) => {
                  const act = actOf(s);
                  return (
                    <motion.li
                      key={s}
                      data-sit-law={s}
                      initial={{ opacity: 0, x: m.reduced ? 0 : -12 }}
                      animate={{ opacity: 1, x: 0, transition: { delay: m.reduced ? 0 : 0.08 * i, duration: 0.35, ease: EASE_DAWN } }}
                      className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-soft"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        {act && <span className="text-sm font-semibold text-muted">{t(`law.acts.${act.id}.name`)}</span>}
                        <FactMeta />
                      </span>
                      <span className="font-display text-base font-semibold text-ink md:text-lg">{t(`law.sec.${s}.name`)}</span>
                      <span className="text-base text-ink">{t(`law.sec.${s}.means`)}</span>
                      {WITH_PENALTY.has(s) && (
                        <span className="flex items-start gap-2 rounded-input bg-sun px-3 py-2 text-sm text-ink">
                          <Gavel aria-hidden size={16} className="mt-0.5 shrink-0" />
                          <span><strong>{t('law.acts.pen')}:</strong> {t(`law.sec.${s}.pen`)}</span>
                        </span>
                      )}
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        {act && <Source n={act.ref} />}
                        <button type="button" onClick={() => onRead(s)} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
                          {t('law.sit.toLaw')}
                          <ArrowRight aria-hidden size={16} />
                        </button>
                      </span>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
            <ol className="flex flex-col gap-3">
              {steps.map(({ k, icon: Icon }, i) => (
                <motion.li
                  key={k}
                  initial={{ opacity: 0, y: m.reduced ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: m.reduced ? 0 : 0.15 + 0.1 * i, duration: 0.35, ease: EASE_DAWN } }}
                  className="flex gap-3 rounded-card bg-primary-soft p-4"
                >
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-primary"><Icon size={20} /></span>
                  <span className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-primary">{t(`law.sit.${k}`)}</span>
                    <span className="text-base text-ink">{t(`law.sit.${cur.id}.${k}`)}</span>
                  </span>
                </motion.li>
              ))}
            </ol>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Tab 3: the CSA timeline (the line draws, the steps follow), the honest evidence steps, and the law's limits. */
function Court() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const draw = (axis: 'scaleX' | 'scaleY'): Variants => {
    const at = (v: number) => (axis === 'scaleX' ? { scaleX: v } : { scaleY: v });
    return m.reduced ? { hidden: at(1), show: at(1) } : { hidden: at(0), show: { ...at(1), transition: { duration: 1.4, ease: EASE_DAWN } } };
  };
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('law.court.title')}</h3>
        <motion.ol
          className="relative grid gap-6 md:grid-cols-4"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: m.reduced ? 0 : 0.3 } } }}
          data-testid="law-timeline"
        >
          <motion.span aria-hidden variants={draw('scaleY')} className="absolute bottom-5 left-5 top-5 w-0.5 origin-top bg-primary md:hidden" />
          <motion.span aria-hidden variants={draw('scaleX')} className="absolute left-5 right-5 top-5 hidden h-0.5 origin-left bg-primary md:block" />
          {STEPS.map((s, i) => (
            <motion.li key={s} variants={m.reduced ? m.stagger : item} className="relative flex gap-4 md:flex-col">
              <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-surface ring-4 ring-paper">{num(i + 1, lang)}</span>
              <span className="flex flex-col gap-1">
                <span className="self-start rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`law.court.${s}.s`)}</span>
                <span className="font-display text-lg font-semibold text-ink">{t(`law.court.${s}.t`)}</span>
                <span className="text-base text-ink">{t(`law.court.${s}.b`)}</span>
              </span>
            </motion.li>
          ))}
        </motion.ol>
        <div className="grid gap-3 md:grid-cols-2">
          <p className="flex flex-col gap-1 rounded-card bg-surface p-4 text-base text-ink shadow-soft">{t('law.court.tribunals')}<Source n={14} /></p>
          <p className="flex flex-col gap-1 rounded-card bg-surface p-4 text-base text-ink shadow-soft">{t('law.court.pca')}<Source n={4} /></p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-5 shadow-soft">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><Landmark aria-hidden size={22} className="text-primary" />{t('law.court.evTitle')}</h3>
          <Stagger as="ol" className="flex flex-col gap-3">
            {EVIDENCE.map((e, i) => (
              <Item key={e} className="flex gap-3">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-primary">{num(i + 1, lang)}</span>
                <span className="text-base text-ink">{t(`law.court.${e}`)}</span>
              </Item>
            ))}
          </Stagger>
          <Source n={5} />
        </div>
        <div className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-5 shadow-soft">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><CircleAlert aria-hidden size={22} className="text-accent-ink" />{t('law.court.limitsTitle')}</h3>
          <Stagger className="flex flex-col gap-3">
            {LIMITS.map((l) => (
              <Item key={l} className="rounded-input bg-warning-bg p-3 text-base text-ink">{t(`law.court.${l}`)}</Item>
            ))}
          </Stagger>
          <span className="flex flex-wrap gap-x-3"><Source n={3} /><Source n={7} /></span>
        </div>
      </div>
    </div>
  );
}

/** Tab 4: who can act on a case (proposal 9.4); tap-to-call only for numbers in the checked directory. */
function Who() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-muted">{t('law.who.intro')}</p>
      <Stagger className="grid gap-3 md:grid-cols-2">
        {WHO.map((w) => (
          <Item key={w.id} data-who={w.id} className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-soft">
            <span className="font-display text-lg font-semibold text-ink">{t(`law.who.${w.id}.name`)}</span>
            <span className="text-base text-ink">{t(`law.who.${w.id}.role`)}</span>
            <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <Source n={w.ref} />
              {w.tel && (
                <a href={`tel:${w.tel}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-surface hover:bg-primary-hover">
                  <Phone aria-hidden size={16} />
                  {t('law.who.call', { number: digits(w.tel, lang) })}
                </a>
              )}
            </span>
          </Item>
        ))}
      </Stagger>
      <div className="mt-4 flex flex-col gap-1">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><ShieldPlus aria-hidden size={22} className="text-primary" />{t('law.support.title')}</h3>
        <p className="text-base text-muted">{t('law.support.intro')}</p>
      </div>
      <Stagger className="grid gap-3 md:grid-cols-3">
        {SUPPORT.map((w) => (
          <Item key={w.id} data-support={w.id} className="flex flex-col gap-2 rounded-card border border-line bg-mint p-4 shadow-soft">
            <span className="font-display text-lg font-semibold text-ink">{t(`law.support.${w.id}.name`)}</span>
            <span className="text-base text-ink">{t(`law.support.${w.id}.role`)}</span>
            <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <Source n={w.ref} />
              {w.url && (
                <a href={w.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
                  <ExternalLink aria-hidden size={16} />
                  {t('law.support.official')}
                </a>
              )}
            </span>
          </Item>
        ))}
      </Stagger>
    </div>
  );
}

/** The whole section. Reading a law from a situation switches to the laws tab with that section open. */
export function LawHub() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [tab, setTab] = useState('situation');
  const [focus, setFocus] = useState<string | null>(null);
  const read = (section: string) => { setFocus(section); setTab('acts'); };
  const panel = (node: ReactNode) => (
    <motion.div initial={{ opacity: 0, y: m.reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0, transition: { duration: m.reduced ? 0.2 : 0.35, ease: EASE_DAWN } }}>
      {node}
    </motion.div>
  );
  const label = (icon: ReactNode, text: string) => <span className="inline-flex items-center gap-2">{icon}{text}</span>;

  return (
    <Section id="law" title={t('law.title')} intro={t('law.intro')}>
      <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" >
        {TRUST.map(({ id, icon: Icon, tint }) => (
          <Item key={id} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4 shadow-soft">
            <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-ink ${tint}`}><Icon size={20} /></span>
            <span className="flex flex-col">
              <span className="font-semibold text-ink">{t(`law.trust.${id}.t`)}</span>
              <span className="text-sm text-muted">{t(`law.trust.${id}.b`)}</span>
            </span>
          </Item>
        ))}
      </Stagger>
      <p className="flex items-start gap-3 rounded-card bg-mint p-4 text-base text-ink" data-testid="law-updated">
        <RefreshCw aria-hidden size={20} className="mt-0.5 shrink-0 text-primary" />
        <span>{t('law.updated')} <Source n={3} /></span>
      </p>
      <Tabs
        label={t('law.tabsLabel')}
        value={tab}
        onValueChange={(v) => { setTab(v); if (v !== 'acts') setFocus(null); }}
        tabs={[
          { value: 'situation', label: label(<Compass aria-hidden size={18} />, t('law.tabs.situation')), content: panel(<Situations onRead={read} />) },
          { value: 'acts', label: label(<Library aria-hidden size={18} />, t('law.tabs.acts')), content: panel(<LawActs focus={focus} />) },
          { value: 'ready', label: label(<ListChecks aria-hidden size={18} />, t('law.tabs.ready')), content: panel(<div className="flex flex-col gap-10"><LawReady /><LawDraft /></div>) },
          { value: 'faq', label: label(<MessagesSquare aria-hidden size={18} />, t('law.tabs.faq')), content: panel(<LawFaq onRead={read} onTab={setTab} />) },
          { value: 'mate', label: label(<Bot aria-hidden size={18} />, t('law.tabs.mate')), content: panel(<LawMate onRead={read} />) },
          { value: 'court', label: label(<Gavel aria-hidden size={18} />, t('law.tabs.court')), content: panel(<Court />) },
          { value: 'who', label: label(<Users aria-hidden size={18} />, t('law.tabs.who')), content: panel(<Who />) },
        ]}
      />
      <div className="flex flex-col gap-3 rounded-panel bg-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{t('law.disclaimer')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <ButtonLink to="/app">{t('law.cta.plan')}</ButtonLink>
          <ButtonLink href={`tel:${AID}`} look="outline"><Phone aria-hidden size={18} />{t('law.cta.aid', { number: digits(AID, lang) })}</ButtonLink>
        </div>
      </div>
    </Section>
  );
}
