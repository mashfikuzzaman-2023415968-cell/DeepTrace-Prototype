// Timeline (redesign brief 8, 14): a calm chronological list for custody records, monitoring checks and the
// escalation steps. A thin thread joins the entries; each node says its state with an icon and words, never colour
// alone. `pulse` lets one real, new entry announce itself once; nothing travels along the line on its own.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE_DAWN, useMotion } from '../theme/motion';
import { cx } from './cx';

/** The state of one entry: done (filled), current (ringed in coral), waiting (outlined), or a plain note. */
export type TimelineState = 'done' | 'current' | 'waiting' | 'note';

/** One entry: its title, optional time and body, its state and an optional icon inside the node. */
export interface TimelineItem {
  id: string;
  title: ReactNode;
  time?: ReactNode;
  body?: ReactNode;
  state?: TimelineState;
  icon?: ReactNode;
  /** Set only for an entry that just happened (a real event): its node glows once. */
  pulse?: boolean;
}

const NODE: Record<TimelineState, string> = {
  done: 'border-primary bg-primary text-surface',
  current: 'border-primary bg-surface text-primary ring-4 ring-coral/25',
  waiting: 'border-edge bg-surface text-muted',
  note: 'border-iris bg-lilac text-iris-ink',
};

/** An ordered timeline. Pass a label so screen readers hear what it lists. */
export function Timeline({ items, label, className }: { items: TimelineItem[]; label: string; className?: string }) {
  const m = useMotion();
  return (
    <ol aria-label={label} className={cx('relative flex flex-col', className)}>
      {items.map((it, i) => {
        const state = it.state ?? 'note';
        const last = i === items.length - 1;
        return (
          <li key={it.id} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span aria-hidden className="absolute bottom-0 left-[17px] top-9 w-0.5 rounded-full bg-gradient-to-b from-porcelain via-lilac to-peach" />}
            <motion.span
              aria-hidden
              className={cx('relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-sm', NODE[state])}
              initial={it.pulse && !m.reduced ? { scale: 0.6, boxShadow: '0 0 0 0 rgb(212 107 115 / .5)' } : false}
              animate={it.pulse && !m.reduced ? { scale: 1, boxShadow: ['0 0 0 0 rgb(212 107 115 / .5)', '0 0 0 14px rgb(212 107 115 / 0)'] } : undefined}
              transition={{ duration: 0.9, ease: EASE_DAWN }}
            >
              {it.icon}
            </motion.span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="font-ui text-base font-semibold leading-snug text-ink">{it.title}</p>
              {it.time && <p className="font-ui text-sm text-muted">{it.time}</p>}
              {it.body && <div className="mt-1 font-ui text-sm text-ink">{it.body}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
