// T-LOCK (spec 9.1, FR-1.5): after a PIN, the idle timer locks the vault at 120 s; the exit mark is cleared.
import { expect, it, vi } from 'vitest';
import { session } from '@/core/store';
import { afterUnlock } from './session';

it('T-LOCK: idle lock at 120 s, exit mark cleared on unlock', async () => {
  localStorage.setItem('dt.exit', '1');
  await session.setPin('2468'); // sets and unlocks
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); // only timers: IndexedDB keeps working
  try {
    afterUnlock();
    expect(localStorage.getItem('dt.exit')).toBeNull();
    vi.advanceTimersByTime(119_000);
    expect(session.isUnlocked()).toBe(true);
    vi.advanceTimersByTime(2_000);
    expect(session.isUnlocked()).toBe(false); // the shell's guard then redirects (e2e p1-taeen)
  } finally {
    vi.useRealTimers();
  }
});
