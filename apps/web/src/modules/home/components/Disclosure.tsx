// Guided Clarity: one expandable card. The header (a 44 px button with aria-expanded) always shows the short facts;
// the body holds the full text and only mounts when open. Controlled, so a parent can offer "Open all" / "Close all".
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cx } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';

export interface DisclosureProps {
  open: boolean;
  onToggle: () => void;
  header: ReactNode;
  children: ReactNode;
  /** Heading level of the header button's wrapper (the button sits inside a heading for screen-reader navigation). */
  level?: 3 | 4;
  className?: string;
  /** Extra attributes for the outer element (data-* hooks for tests). */
  data?: Record<`data-${string}`, string>;
  id?: string;
  tone?: 'surface' | 'paper';
}

/** An expandable card: header always visible, body revealed with a short height-and-fade (a fade with reduced motion). */
export function Disclosure({ open, onToggle, header, children, level = 3, className, data, id, tone = 'surface' }: DisclosureProps) {
  const m = useMotion();
  const uid = useId();
  const bodyId = `${uid}-body`;
  const H = level === 3 ? 'h3' : 'h4';
  const reveal = m.reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 } };
  return (
    <div
      id={id}
      {...data}
      className={cx(
        'scroll-mt-28 overflow-hidden rounded-card border transition-[border-color,box-shadow] duration-200',
        tone === 'surface' ? 'bg-surface' : 'bg-paper',
        open ? 'border-primary/30 shadow-soft' : 'border-line',
        className,
      )}
    >
      <H className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className="group flex min-h-11 w-full items-start gap-3 p-4 text-left focus-visible:outline-offset-[-3px]"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">{header}</span>
          <span aria-hidden className={cx('mt-0.5 grid size-8 shrink-0 place-items-center rounded-full transition-colors', open ? 'bg-primary text-surface' : 'bg-primary-soft text-primary group-hover:bg-porcelain')}>
            <ChevronDown size={18} className={cx('transition-transform duration-300 ease-dawn motion-reduce:transition-none', open && 'rotate-180')} />
          </span>
        </button>
      </H>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body" id={bodyId} {...reveal} transition={{ duration: m.reduced ? 0.15 : 0.32, ease: EASE_DAWN }} className="overflow-hidden">
            <div className="flex flex-col gap-3 border-t border-line px-4 pb-4 pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "Open all" / "Close all" for a list of disclosures. */
export function ExpandAll({ allOpen, onOpen, onClose, openLabel, closeLabel }: { allOpen: boolean; onOpen: () => void; onClose: () => void; openLabel: string; closeLabel: string }) {
  return (
    <button
      type="button"
      onClick={allOpen ? onClose : onOpen}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-edge bg-surface px-4 text-sm font-semibold text-primary hover:bg-primary-soft"
    >
      <ChevronDown aria-hidden size={16} className={cx('transition-transform duration-300', allOpen && 'rotate-180')} />
      {allOpen ? closeLabel : openLabel}
    </button>
  );
}
