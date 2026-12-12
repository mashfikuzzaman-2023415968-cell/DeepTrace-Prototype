// The deletion policy (CP-14, application "configurable deletion policy"; FR-12.1): delete everything on this phone
// when the notes have not been opened for 30 or 90 days. Default: never. Only the deadline date is kept, in plain
// localStorage, so the check can run on the unlock screen before any PIN: the data goes even if nobody unlocks again.
// The date says nothing about the case; Delete everything (wipeAll) clears it with the rest.
import { caseStore } from '@/core/store';

/** The choices: never, or after this many days unopened. */
export type DeleteAfter = 'never' | 30 | 90;
/** The choices, in screen order. */
export const DELETE_AFTER: DeleteAfter[] = ['never', 30, 90];
const KEY = 'dt.expire';
const DAY = 86_400_000;

interface Stored { days: 30 | 90; at: string } // `at`: the deadline (last opened + days)

function read(): Stored | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stored | null;
    return s && (s.days === 30 || s.days === 90) && !Number.isNaN(Date.parse(s.at)) ? s : null;
  } catch {
    return null; // an unreadable value is treated as "never": deleting a case on a garbled date would be worse
  }
}

/** The current choice. */
export function readPolicy(): DeleteAfter {
  return read()?.days ?? 'never';
}

/** Saves a choice; the clock starts now. */
export function setPolicy(p: DeleteAfter, now = new Date()): void {
  if (p === 'never') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify({ days: p, at: new Date(now.getTime() + p * DAY).toISOString() }));
}

/** After every unlock: the notes were opened, so the deadline moves forward. */
export function markOpened(now = new Date()): void {
  const s = read();
  if (s) setPolicy(s.days, now);
}

/** On the unlock screen, before the PIN: past the deadline, delete everything. True when it deleted. */
export async function checkDeletionPolicy(now = new Date()): Promise<boolean> {
  const s = read();
  if (!s || now.getTime() < Date.parse(s.at)) return false;
  await caseStore.wipeAll();
  return true;
}
