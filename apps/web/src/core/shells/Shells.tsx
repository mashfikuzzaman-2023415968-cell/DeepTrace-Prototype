// The four shells of spec 4.3.
import { motion } from 'framer-motion';
import type { Lang } from '../contracts';
import { Suspense, useEffect, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getModuleApi } from '../module';
import { session } from '../store';
import { MeshBackdrop } from '../graphics/atmosphere';
import { JamdaniLattice } from '../graphics/motifs';
import { useMotion } from '../theme/motion';
import { cx, EyebrowContext, LanguageToggle, num, PrototypeRibbon, Toaster } from '../ui';
import { STAGES, stageOf } from './nav';
import { JourneyBar, NextStep } from './Journey';
import { WhyPanel } from './WhyPanel';
import { AppNav } from './AppNav';
import { Guide } from './Guide';
import { EXIT_FLAG, QuickExit } from './QuickExit';
import { EmergencyButton } from './Emergency';
import { useHead } from './head';

/** Intake and entry screens reachable while locked. After a QuickExit only `/app` and `/app/unlock` stay open. */
const OPEN = ['/app', '/app/start', '/app/danger', '/app/age', '/app/child', '/app/pin', '/app/unlock'];
const OPEN_AFTER_EXIT = ['/app', '/app/unlock'];

/** The floating Law-Mate the home module offers the app (lazy); shown only after the PIN, like the sidebar. */
const AppCompanion = getModuleApi<{ AppCompanion?: ComponentType }>('home')?.AppCompanion;

/** Where a locked visitor goes: unlock if a PIN exists, else the neutral landing. Null while deciding. */
function useLockRedirect(): string | null {
  const { pathname } = useLocation();
  // The idle timer locks the session outside React; poll it so the page re-renders (only) when the state flips.
  // The decision below always reads the live session, never this possibly second-old copy.
  const [, setUnlocked] = useState(() => session.isUnlocked());
  useEffect(() => {
    const id = setInterval(() => setUnlocked(session.isUnlocked()), 1000);
    return () => clearInterval(id);
  }, []);
  const [target, setTarget] = useState<string | null>(null);
  const open = (localStorage.getItem(EXIT_FLAG) ? OPEN_AFTER_EXIT : OPEN).includes(pathname.replace(/\/$/, '') || '/');
  const blocked = !open && !session.isUnlocked();
  useEffect(() => {
    let live = true;
    if (blocked) session.hasPin().then((p) => live && setTarget(p ? '/app/unlock' : '/app'));
    return () => { live = false; };
  }, [blocked, pathname]);
  return blocked ? (target ?? 'wait') : null;
}

/** Renders the page, nothing while the PIN check runs, or the redirect for a locked visitor. */
function Guarded() {
  const redirect = useLockRedirect();
  return redirect === 'wait' ? null : redirect ? <Navigate to={redirect} replace /> : <Outlet />;
}

/** `/app/*`: looks like "Notes", QuickExit everywhere, lock guard, no back-forward-cache ghosts. After the PIN, laptops
 * also get the sidebar; intake screens never show it, so the app still looks like plain notes until unlocked. */
export function AppShell() {
  useHead('Notes', '/icons/notes.svg');
  const { pathname } = useLocation();
  useEffect(() => {
    // A page restored from the back-forward cache could show old in-memory state: reload it instead.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const m = useMotion();
  const { t, i18n } = useTranslation('core');
  const nav = !OPEN.includes(pathname.replace(/\/$/, '')) && session.isUnlocked();
  const stage = nav ? stageOf(pathname) : undefined; // only after the PIN, so the disguise never names a stage
  const main = !!stage && pathname.replace(/\/$/, '').split('/').length === 3; // /app/<screen>, not a detail page
  return (
    <div className="relative flex min-h-dvh bg-paper text-ink">
      {/* Unlocked only: the First Light mesh drifts very slowly behind the screens (paused offscreen, in hidden tabs and
          with reduced motion). Text never sits on it directly. The disguise before the PIN stays plain paper. */}
      {nav && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 opacity-70">
          <MeshBackdrop tone="first-light" />
        </div>
      )}
      {nav && <AppNav />}
      <div className="relative min-w-0 flex-1">
        <header className={cx('sticky top-0 z-40 pt-[env(safe-area-inset-top)]', nav ? 'bg-[color-mix(in_srgb,var(--paper)_55%,transparent)] backdrop-blur-md' : 'bg-paper')}>
          <PrototypeRibbon />
          <div className={cx('mx-auto flex max-w-app items-center justify-between gap-1.5 px-2 py-2 min-[400px]:gap-2 min-[400px]:px-3', main && 'xl:max-w-[1180px] xl:px-6')}>
            <LanguageToggle />
            <div className="flex shrink-0 items-center gap-1.5 min-[400px]:gap-2">
              <EmergencyButton />
              <QuickExit />
            </div>
          </div>
        </header>
        {/* Main screens: the stage bar on top, "Next step" and "Why this matters" under the screen; on wide laptops
            the "why" moves to a right-hand column. Detail screens keep the plain stage eyebrow. */}
        {/* Each screen fades up as it opens (no fade with reduced motion). */}
        <motion.div key={pathname} variants={m.reveal} initial={m.reduced ? false : 'hidden'} animate="show">
          <div className={cx(main && 'xl:mx-auto xl:grid xl:max-w-[1180px] xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-2 xl:pr-6')}>
            <div className="min-w-0">
              {main && <JourneyBar stage={stage} />}
              <EyebrowContext.Provider value={stage && !main ? t('stageEyebrow', { n: num(STAGES.findIndex((x) => x.id === stage) + 1, i18n.language as Lang), name: t(`nav.stage.${stage}`) }) : null}>
                <Guarded />
              </EyebrowContext.Provider>
              {main && <NextStep path={pathname} />}
              {main && <div className="xl:hidden"><WhyPanel path={pathname} /></div>}
            </div>
            {main && <aside className="hidden xl:block"><div className="sticky top-24"><WhyPanel path={pathname} /></div></aside>}
          </div>
        </motion.div>
      </div>
      {nav && <Guide />}
      {nav && AppCompanion && <Suspense fallback={null}><AppCompanion /></Suspense>}
      <Toaster />
    </div>
  );
}

/** `/`, `/help`, `/demo`: the branded public site (nav and footer are built by the home module in P1). */
export function PublicShell() {
  useHead('DeepTrace', '/icons/deeptrace.png');
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <Outlet />
      <Toaster />
    </div>
  );
}

/** `/partner/*`, `/dashboard`: dark workbench with a "simulated" ribbon. */
export function PartnerShell() {
  useHead('DeepTrace · Partner', '/icons/deeptrace.png');
  const { i18n } = useTranslation();
  return (
    <div className="relative min-h-dvh bg-night text-paper">
      {/* Midnight Sanctuary: a faded Jamdani lattice at the top; text always sits on the opaque navy. */}
      <JamdaniLattice tone="periwinkle" className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full opacity-20 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div role="note" className="relative bg-lilac px-4 py-1 text-center text-sm font-medium text-ink">
        {i18n.language === 'bn' ? 'পার্টনার ভিউ · সিমুলেটেড' : 'Partner view · simulated'}
      </div>
      <Outlet />
      <Toaster />
    </div>
  );
}

/** `/app/pack/print`: no chrome, white paper, same neutral title and the same lock guard as the app. */
export function PrintShell() {
  useHead('Notes', '/icons/notes.svg');
  return (
    <div className="bg-white text-black print:p-0">
      <Guarded />
    </div>
  );
}
