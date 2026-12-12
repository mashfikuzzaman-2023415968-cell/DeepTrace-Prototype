// QuickExit (FR-1.2, spec 4.3): lock, forget the tab's state, mark the exit, leave without a history entry.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { bus } from '../events';
import { session } from '../store';
import { Button } from '../ui';

/** localStorage flag set by QuickExit; cleared by a successful unlock or by Start on `/app`. Neutral name on purpose. */
export const EXIT_FLAG = 'dt.exit';
const AWAY = 'https://www.google.com/search?q=weather';

/** Leaves now. In-memory triage (danger, under18) dies with the page; a bfcache restore reloads (AppShell). */
// eslint-disable-next-line react-refresh/only-export-components -- modules call quickExit directly (child path Leave); HMR cost only in dev
export function quickExit() {
  bus.emit('session:locked', {});
  session.lock();
  sessionStorage.clear();
  localStorage.setItem(EXIT_FLAG, '1');
  location.replace(navigator.onLine ? AWAY : 'about:blank'); // replace: the current screen leaves no history entry
}

/** Esc pressed twice within a second also exits. */
function useEscTwice() {
  useEffect(() => {
    let last = -Infinity; // not 0: event time counts from page load, so one Esc in the first second would exit
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (e.timeStamp - last < 1000) quickExit();
      last = e.timeStamp;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** The exit button in the app shell's sticky top bar, so it is visible on every app screen. Ink, never red (spec 6). */
export function QuickExit() {
  const { t } = useTranslation('core');
  useEscTwice();
  return (
    <Button variant="ink" onClick={quickExit} className="px-3 min-[400px]:px-4">
      {t('exit')}
    </Button>
  );
}
