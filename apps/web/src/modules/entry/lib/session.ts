// What entry does around the vault's session: start the 2-minute idle lock and forget the QuickExit mark.
import { EXIT_FLAG } from '@/core/shells/QuickExit';
import { session } from '@/core/store';

/** After a PIN is set or entered: the exit mark is cleared (spec 4.3) and the idle lock starts (FR-1.5). */
export function afterUnlock() {
  localStorage.removeItem(EXIT_FLAG);
  session.startIdleTimer(120_000);
}

/** Tapping Start or Open on the neutral landing also clears the exit mark (spec 4.3). */
export function clearExitMark() {
  localStorage.removeItem(EXIT_FLAG);
}
