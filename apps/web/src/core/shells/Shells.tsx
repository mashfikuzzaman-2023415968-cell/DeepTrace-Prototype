// The four shells of spec 4.3.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { session } from '../store';
import { LanguageToggle, PrototypeRibbon, Toaster } from '../ui';
import { AppNav } from './AppNav';
import { Guide } from './Guide';
import { EXIT_FLAG, QuickExit } from './QuickExit';
import { useHead } from './head';

/** Intake and entry screens reachable while locked. After a QuickExit only `/app` and `/app/unlock` stay open. */
const OPEN = ['/app', '/app/start', '/app/danger', '/app/age', '/app/child', '/app/pin', '/app/unlock'];
const OPEN_AFTER_EXIT = ['/app', '/app/unlock'];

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
  const nav = !OPEN.includes(pathname.replace(/\/$/, '')) && session.isUnlocked();
  return (
    <div className="flex min-h-dvh bg-paper text-ink">
      {nav && <AppNav />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 bg-paper pt-[env(safe-area-inset-top)]">
          <PrototypeRibbon />
          <div className="mx-auto flex max-w-app items-center justify-between gap-2 px-3 py-2">
            <LanguageToggle />
            <QuickExit />
          </div>
        </header>
        <Guarded />
      </div>
      {nav && <Guide />}
      <Toaster />
    </div>
  );
}

/** `/`, `/help`, `/demo`: the branded public site (nav and footer are built by the home module in P1). */
export function PublicShell() {
  useHead('DeepTrace', '/icons/deeptrace.svg');
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <Outlet />
      <Toaster />
    </div>
  );
}

/** `/partner/*`, `/dashboard`: dark workbench with a "simulated" ribbon. */
export function PartnerShell() {
  useHead('DeepTrace · Partner', '/icons/deeptrace.svg');
  const { i18n } = useTranslation();
  return (
    <div className="min-h-dvh bg-night text-paper">
      <div role="note" className="bg-accent px-4 py-1 text-center text-sm text-ink">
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
