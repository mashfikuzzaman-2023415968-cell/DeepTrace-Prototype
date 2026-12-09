// One loader for the spread screens (fail closed, like seal's #19 fix): a locked vault is left to the shell, which
// shows the PIN screen; any other error is 'failed', so a screen never shows "nothing here yet" for a case it could
// not read.
import { useEffect, useState } from 'react';
import { LockedError } from '@/core/store';

/**
 * Runs `load` once (pass a function defined outside the component). Returns the data (null while loading, 'failed'
 * after a real error) and its setter, for screens that change what they show.
 */
export function useCaseLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<T | 'failed' | null>(null);
  useEffect(() => {
    let live = true;
    load()
      .then((d) => live && setState(d))
      .catch((e: unknown) => live && !(e instanceof LockedError) && setState('failed'));
    return () => { live = false; };
  }, [load]);
  return [state, setState] as const;
}
