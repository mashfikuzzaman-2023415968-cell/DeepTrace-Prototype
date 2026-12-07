// BottomActionBar (spec 6.3 rule 2): the screen's one primary action, sticky at the bottom, above the safe area
// and above the on-screen keyboard (visualViewport tells us how much of the layout viewport the keyboard covers).
import { useEffect, useState, type ReactNode } from 'react';
import { cx } from './cx';

/** Height in px of whatever (the keyboard) covers the bottom of the layout viewport; 0 where visualViewport is missing. */
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}

/** Sticky footer holding the primary action (and at most a secondary one, such as Not now, under it). */
export function BottomActionBar({ children, className }: { children: ReactNode; className?: string }) {
  const inset = useKeyboardInset();
  return (
    <div
      className={cx('pb-safe sticky bottom-0 z-30 border-t border-line bg-paper px-4 pt-3', className)}
      style={{ bottom: inset }}
    >
      <div className="mx-auto flex max-w-app flex-col gap-2">{children}</div>
    </div>
  );
}
