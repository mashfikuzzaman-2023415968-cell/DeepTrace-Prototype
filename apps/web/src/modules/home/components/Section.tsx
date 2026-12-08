// One homepage section: anchor id for the nav, `data-section` for the tests, an h2, and the `reveal` entrance.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cx } from '@/core/ui';
import { useMotion } from '@/core/theme/motion';
import type { SectionId } from '../content';

/** Props: the section id, its (translated) title, an optional intro line and a dark `night` tone. */
export interface SectionProps {
  id: SectionId;
  title: string;
  intro?: ReactNode;
  tone?: 'paper' | 'night';
  children: ReactNode;
}

/** A full-width band with a 1200 px content column. Reveal only fades and lifts: the content is always in the DOM. */
export function Section({ id, title, intro, tone = 'paper', children }: SectionProps) {
  const m = useMotion();
  return (
    <section
      id={id}
      data-section={id}
      aria-labelledby={`${id}-title`}
      className={cx('scroll-mt-20', tone === 'night' ? 'bg-night text-surface' : 'bg-paper text-ink')}
    >
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.05 }}
        variants={m.reveal}
        className="mx-auto flex max-w-site flex-col gap-6 px-4 py-14 md:px-6 md:py-20 lg:px-8"
      >
        <div className="flex max-w-app flex-col gap-3">
          <h2 id={`${id}-title`} className="font-display text-[24px] font-semibold leading-tight md:text-[32px]">
            {title}
          </h2>
          {intro && <p className={cx('text-base', tone === 'night' ? 'text-night-muted' : 'text-muted')}>{intro}</p>}
        </div>
        {children}
      </motion.div>
    </section>
  );
}
