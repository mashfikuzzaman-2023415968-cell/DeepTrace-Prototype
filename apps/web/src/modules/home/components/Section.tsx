// A titled block inside a public page: an h2 (the page has the h1), an optional intro line, and the `reveal` entrance.
// The content is always in the DOM; reveal only fades and lifts it.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cx } from '@/core/ui';
import { useMotion } from '@/core/theme/motion';

/** Props: an id for the heading link and tests, the translated title, an optional intro and extra classes. */
export interface SectionProps { id: string; title: string; intro?: ReactNode; className?: string; children: ReactNode }

/** One section of a page. */
export function Section({ id, title, intro, className, children }: SectionProps) {
  const m = useMotion();
  return (
    <motion.section
      id={id}
      data-section={id}
      aria-labelledby={`${id}-title`}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.05 }}
      variants={m.reveal}
      className={cx('flex scroll-mt-20 flex-col gap-6', className)}
    >
      <div className="flex max-w-3xl flex-col gap-2">
        <h2 id={`${id}-title`} className="font-display text-[24px] font-semibold leading-tight text-ink md:text-[32px]">{title}</h2>
        {intro && <p className="max-w-read text-base text-muted md:text-lg">{intro}</p>}
      </div>
      {children}
    </motion.section>
  );
}
