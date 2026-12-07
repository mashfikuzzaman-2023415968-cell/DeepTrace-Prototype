// The four shells of spec 4.3. Plain markup until Raisa's core/ui primitives are wired in.
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { EXIT_FLAG, QuickExit } from './QuickExit';
import { useHead } from './head';
import { session } from './vault';

/** Intake and entry screens reachable while locked. After a QuickExit only `/app` and `/app/unlock` stay open. */
const OPEN = ['/app', '/app/start', '/app/danger', '/app/age', '/app/child', '/app/pin', '/app/unlock'];
const OPEN_AFTER_EXIT = ['/app', '/app/unlock'];

/** Where a locked visitor goes: unlock if a PIN exists, else the neutral landing. Null while deciding. */
function useLockRedirect(): string | null {
  const { pathname } = useLocation();
  const [tick, setTick] = useState(0);
  const [target, setTarget] = useState<string | null>(null);
  // The idle timer locks the session outside React; re-check every second so the redirect follows it.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const open = (localStorage.getItem(EXIT_FLAG) ? OPEN_AFTER_EXIT : OPEN).includes(pathname.replace(/\/$/, '') || '/');
  const blocked = !open && !session.isUnlocked();
  useEffect(() => {
    let live = true;
    if (blocked) session.hasPin().then((p) => live && setTarget(p ? '/app/unlock' : '/app'));
    return () => { live = false; };
  }, [blocked, pathname, tick]);
  return blocked ? (target ?? 'wait') : null;
}

/** `/app/*`: looks like "Notes", QuickExit everywhere, lock guard, no back-forward-cache ghosts. */
export function AppShell() {
  useHead('Notes', '/icons/notes.svg');
  useEffect(() => {
    // A page restored from the back-forward cache could show old in-memory state: reload it instead.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const redirect = useLockRedirect();
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <QuickExit />
      {redirect === 'wait' ? null : redirect ? <Navigate to={redirect} replace /> : <Outlet />}
    </div>
  );
}

/** `/`, `/help`, `/demo`: the branded public site (nav and footer are built by the home module in P1). */
export function PublicShell() {
  useHead('DeepTrace', '/icons/deeptrace.svg');
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <Outlet />
    </div>
  );
}

/** `/partner/*`, `/dashboard`: dark workbench with a "simulated" ribbon. */
export function PartnerShell() {
  useHead('DeepTrace · Partner', '/icons/deeptrace.svg');
  return (
    <div className="min-h-dvh bg-night text-paper">
      <div role="note" className="bg-accent px-4 py-1 text-center text-sm text-ink">Partner view · simulated</div>
      <Outlet />
    </div>
  );
}

/** `/app/pack/print`: no chrome, white paper. Same neutral title as the app. */
export function PrintShell() {
  useHead('Notes', '/icons/notes.svg');
  return (
    <div className="bg-white text-black print:p-0">
      <Outlet />
    </div>
  );
}
