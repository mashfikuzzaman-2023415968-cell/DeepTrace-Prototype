// Tooltip (redesign brief 8): a short hint that appears on hover AND on keyboard focus, wired with aria-describedby.
// Never the only place a meaning lives (no hover-only behaviour, spec 6.3 rule 3): the control keeps its own name.
import { useId, type ReactElement, type ReactNode } from 'react';
import { cx } from './cx';

/** Wraps one focusable child; `content` is shown beside it on hover or focus. `side` defaults to the right. */
export function Tooltip({ content, children, side = 'right', className }: { content: ReactNode; children: (describedBy: string) => ReactElement; side?: 'right' | 'top'; className?: string }) {
  const id = useId();
  return (
    <span className={cx('group/tip relative inline-flex', className)}>
      {children(id)}
      <span
        id={id}
        role="tooltip"
        className={cx(
          'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 font-ui text-sm text-paper opacity-0 shadow-lift transition-opacity duration-150',
          'group-hover/tip:opacity-100 group-focus-within/tip:opacity-100',
          side === 'right' ? 'left-full top-1/2 ml-2 -translate-y-1/2' : 'bottom-full left-1/2 mb-2 -translate-x-1/2',
        )}
      >
        {content}
      </span>
    </span>
  );
}
