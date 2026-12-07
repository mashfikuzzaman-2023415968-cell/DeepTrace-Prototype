// What entry does around the vault's session: start the idle lock and forget the QuickExit mark.
import { EXIT_FLAG } from '@/core/shells/QuickExit';
import { session } from '@/core/store';

/** After a PIN is set or entered: the exit mark is cleared (spec 4.3) and the idle lock starts (FR-1.5, core's 2-minute default). */
export function afterUnlock() {
  clearExitMark();
  session.startIdleTimer();
}

/** Tapping Start or Open on the neutral landing also clears the exit mark (spec 4.3). */
export function clearExitMark() {
  localStorage.removeItem(EXIT_FLAG);
}
