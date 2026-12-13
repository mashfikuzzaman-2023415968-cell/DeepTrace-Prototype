// Section 8, "Know the law" (proposal section 9), in the Guided Clarity layout: a compact hero ("Your legal compass"),
// a source-and-review strip with the full notes one tap away, then four destinations instead of seven tabs:
// Find guidance (your situation), Explore laws (the laws, questions), Take action (get ready, complaint to verdict) and
// Support network (who does what). Law-Mate is the floating Guardian Orb (LawMateDock). Every original view keeps its
// id and gets a deep link (#law-acts, #law-mate ...); Back and Forward move between views. Nothing here is legal advice.
import { motion } from 'framer-motion';
import {
  BookOpenCheck, ChevronDown, Compass, Gavel, HandHeart, Info, Library, ListChecks, MessagesSquare, Phone, Quote,
  RefreshCw, UserCheck, type LucideIcon,
} from 'lucide-react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { DESTINATIONS, destinationOf, VIEWS, type DestinationId, type View } from '../law';
import { ButtonLink } from './ButtonLink';
import { GuardianOrb } from './GuardianOrb';
import { LawActs } from './LawActs';
import { LawCompassArt } from './LawCompassArt';
import { LawCourt } from './LawCourt';
import { LawDraft } from './LawDraft';
import { LawFaq } from './LawFaq';
import { useOptionalLawMate } from './LawMateContext';
import { LawReady } from './LawReady';
import { LawSituations } from './LawSituations';
import { LawWho } from './LawWho';
import { Section } from './Section';
import { Source } from './Source';

const AID = '16699';
const TRUST = [
  { id: 'primary', icon: BookOpenCheck, tint: 'bg-mint' },
  { id: 'sourced', icon: Quote, tint: 'bg-primary-soft' },
  { id: 'review', icon: UserCheck, tint: 'bg-peach' },
  { id: 'info', icon: Info, tint: 'bg-sun' },
] as const;
const DEST_ICON: Record<DestinationId, LucideIcon> = { guide: Compass, explore: Library, act: ListChecks, support: HandHeart };
const VIEW_ICON: Record<string, LucideIcon> = { acts: Library, faq: MessagesSquare, ready: ListChecks, court: Gavel };
const HASH = 'law-';

/** The view named by the address (#law-acts), if any. `mate` is not a view: it opens the companion. */
function viewFromHash(): View | null {
  const h = typeof location !== 'undefined' ? location.hash.replace(/^#/, '') : '';
  const v = h.startsWith(HASH) ? h.slice(HASH.length) : '';
  return (VIEWS as readonly string[]).includes(v) ? (v as View) : null;
}

/** The source-and-review strip: four short facts in a row, the full notes and the legal update behind one button. */
function TrustStrip() {
  const { t } = useTranslation('home');
  const m = useMotion();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-3 shadow-soft md:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ul className="flex min-w-0 flex-1 flex-wrap gap-2" aria-label={t('law.gc.strip.label')}>
          {TRUST.map(({ id, icon: Icon, tint }) => (
            <li key={id} className="inline-flex items-center gap-2 rounded-full bg-silver py-1 pl-1 pr-3 text-sm font-semibold text-ink">
              <span aria-hidden className={cx('grid size-7 place-items-center rounded-full', tint)}><Icon size={15} /></span>
              {t(`law.trust.${id}.t`)}
            </li>
          ))}
        </ul>
        <button type="button" aria-expanded={open} aria-controls="law-sources" onClick={() => setOpen((o) => !o)} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full border border-edge px-4 text-sm font-semibold text-primary hover:bg-primary-soft lg:self-auto">
          <RefreshCw aria-hidden size={15} />
          {t(open ? 'law.gc.strip.less' : 'law.gc.strip.more')}
          <ChevronDown aria-hidden size={16} className={cx('transition-transform duration-300', open && 'rotate-180')} />
        </button>
      </div>
      <motion.div
        id="law-sources"
        initial={false}
        animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
        transition={{ duration: m.reduced ? 0 : 0.32, ease: EASE_DAWN }}
        className="overflow-hidden"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map(({ id, icon: Icon, tint }) => (
              <li key={id} className="flex items-start gap-3">
                <span aria-hidden className={cx('grid size-9 shrink-0 place-items-center rounded-full text-ink', tint)}><Icon size={18} /></span>
                <span className="flex flex-col">
                  <span className="font-semibold text-ink">{t(`law.trust.${id}.t`)}</span>
                  <span className="text-sm text-muted">{t(`law.trust.${id}.b`)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-3 rounded-card bg-mint p-3 text-base text-ink" data-testid="law-updated">
            <RefreshCw aria-hidden size={18} className="mt-0.5 shrink-0 text-primary" />
            <span>{t('law.updated')} <Source n={3} /></span>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

/** A destination trigger: icon, label and one line. Radix supplies arrow keys and the aria wiring. */
function DestTrigger({ id }: { id: DestinationId }) {
  const { t } = useTranslation('home');
  const Icon = DEST_ICON[id];
  return (
    <TabsPrimitive.Trigger
      value={id}
      className="group flex min-h-16 items-start gap-3 rounded-card border border-line bg-surface p-3 text-left shadow-soft transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/40 data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:shadow-lift md:p-4"
    >
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-input bg-primary-soft text-primary group-data-[state=active]:bg-surface/15 group-data-[state=active]:text-surface"><Icon size={20} /></span>
      <span className="flex min-w-0 flex-col">
        <span className="font-display text-base font-semibold leading-snug text-ink group-data-[state=active]:text-surface">{t(`law.gc.dest.${id}.t`)}</span>
        <span className="hidden text-sm text-muted group-data-[state=active]:text-periwinkle sm:block">{t(`law.gc.dest.${id}.b`)}</span>
      </span>
    </TabsPrimitive.Trigger>
  );
}

/** The whole section. Reading a law from a situation, an answer or Law-Mate opens the laws view with that section. */
export function LawHub() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const mate = useOptionalLawMate();
  const [view, setViewState] = useState<View>(() => viewFromHash() ?? 'situation');
  const [focus, setFocus] = useState<string | null>(null);

  /** Switch view; `push` adds a history entry so Back returns to the previous view (the page does not jump). */
  const setView = useCallback((v: View, push = true) => {
    setViewState(v);
    if (v !== 'acts') setFocus(null);
    if (push && typeof history !== 'undefined' && location.hash !== `#${HASH}${v}`) history.pushState(null, '', `#${HASH}${v}`);
  }, []);
  const read = useCallback((section: string) => {
    setFocus(section);
    setView('acts');
  }, [setView]);

  // Deep links: open the named view on arrival, follow Back and Forward, and let #law-mate open the companion.
  useEffect(() => {
    const sync = () => {
      const v = viewFromHash();
      if (v) setViewState(v);
      if (location.hash === `#${HASH}mate`) mate?.openPanel();
      if (v || location.hash === `#${HASH}mate`) document.getElementById('law')?.scrollIntoView({ block: 'start' });
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once; `mate.openPanel` is stable in behaviour
  }, []);
  useEffect(() => {
    if (!mate) return;
    mate.registerReader((s) => { read(s); document.getElementById('law-views')?.scrollIntoView({ block: 'start', behavior: m.reduced ? 'auto' : 'smooth' }); });
    return () => mate.registerReader(null);
  }, [mate?.registerReader, read, m.reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const dest = destinationOf(view);
  const panel = (node: ReactNode) => (
    <motion.div key={view} initial={{ opacity: 0, y: m.reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0, transition: { duration: m.reduced ? 0.15 : 0.32, ease: EASE_DAWN } }}>
      {node}
    </motion.div>
  );
  const content: Record<View, ReactNode> = {
    situation: <LawSituations onRead={read} />,
    acts: <LawActs focus={focus} />,
    faq: <LawFaq onRead={read} onTab={(v) => setView(v as View)} />,
    ready: <div className="flex flex-col gap-10"><LawReady /><LawDraft /></div>,
    court: <LawCourt />,
    who: <LawWho />,
    mate: null,
  };

  return (
    <Section
      id="law"
      eyebrow={t('law.gc.eyebrow')}
      title={t('law.gc.title')}
      intro={t('law.intro')}
      art={<LawCompassArt className="h-auto w-full max-w-[420px]" />}
      backdrop="bg-[linear-gradient(135deg,var(--porcelain),var(--lilac)_60%,var(--peach))]"
      after={
        <div className="flex flex-wrap items-center gap-3">
          {mate && (
            <button type="button" onClick={mate.openPanel} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary py-1 pl-1 pr-4 font-semibold text-surface shadow-soft transition-colors hover:bg-primary-hover" data-testid="law-ask-mate">
              <GuardianOrb size={36} />
              {t('law.gc.askMate')}
            </button>
          )}
          <p className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3 py-2 text-sm font-semibold text-ink"><Info aria-hidden size={16} className="text-iris-ink" />{t('law.disclaimer')}</p>
        </div>
      }
    >
      <TrustStrip />

      <TabsPrimitive.Root id="law-views" value={dest} onValueChange={(d) => setView((DESTINATIONS.find((x) => x.id === d)?.views[0] ?? 'situation') as View)} className="flex scroll-mt-24 flex-col gap-5">
        <TabsPrimitive.List aria-label={t('law.gc.destLabel')} className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
          {DESTINATIONS.map((d) => <DestTrigger key={d.id} id={d.id} />)}
        </TabsPrimitive.List>
        {DESTINATIONS.map((d) => (
          <TabsPrimitive.Content key={d.id} value={d.id} className="focus-visible:outline-none">
            {d.views.length > 1 ? (
              <TabsPrimitive.Root value={view} onValueChange={(v) => setView(v as View)} className="flex flex-col gap-5">
                <TabsPrimitive.List aria-label={t(`law.gc.dest.${d.id}.t`)} className="inline-flex flex-wrap gap-1 self-start rounded-full bg-silver p-1">
                  {d.views.map((v) => {
                    const Icon = VIEW_ICON[v];
                    return (
                      <TabsPrimitive.Trigger key={v} value={v} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted transition-colors hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-primary data-[state=active]:shadow-soft md:text-base">
                        {Icon && <Icon aria-hidden size={17} />}
                        {t(`law.tabs.${v}`)}
                      </TabsPrimitive.Trigger>
                    );
                  })}
                </TabsPrimitive.List>
                {d.views.map((v) => (
                  <TabsPrimitive.Content key={v} value={v} className="focus-visible:outline-none">{view === v && panel(content[v])}</TabsPrimitive.Content>
                ))}
              </TabsPrimitive.Root>
            ) : panel(content[d.views[0]])}
          </TabsPrimitive.Content>
        ))}
      </TabsPrimitive.Root>

      <div className="flex flex-col gap-3 rounded-panel bg-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between" data-orb-avoid="">
        <p className="text-sm text-muted">{t('law.disclaimer')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <ButtonLink to="/app">{t('law.cta.plan')}</ButtonLink>
          <ButtonLink href={`tel:${AID}`} look="outline"><Phone aria-hidden size={18} />{t('law.cta.aid', { number: digits(AID, lang) })}</ButtonLink>
        </div>
      </div>
    </Section>
  );
}
