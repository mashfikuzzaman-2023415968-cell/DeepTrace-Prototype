// One homepage section: anchor id for the nav, `data-section` for the tests, an h2, and the `reveal` entrance.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { JamdaniLattice } from '@/core/graphics';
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
      className={cx('relative scroll-mt-20 overflow-hidden', tone === 'night' ? 'bg-night bg-midnight text-surface' : 'bg-paper text-ink')}
    >
      {tone === 'night' && <JamdaniLattice tone="periwinkle" className="pointer-events-none absolute inset-x-0 top-0 h-48 w-full opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />}
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.05 }}
        variants={m.reveal}
        className="relative mx-auto flex max-w-site flex-col gap-6 px-4 py-14 md:px-6 md:py-20 lg:px-8"
      >
        <div className="flex max-w-app flex-col gap-3">
          {/* The Coral Thread in miniature: one short gradient stroke marks every section title. */}
          <span aria-hidden className="h-1 w-12 rounded-full bg-coral-thread" />
          <h2 id={`${id}-title`} className="font-display text-[28px] font-bold leading-tight tracking-[-0.015em] md:text-[40px]">
            {title}
          </h2>
          {intro && <p className={cx('text-base', tone === 'night' ? 'text-night-muted' : 'text-muted')}>{intro}</p>}
        </div>
        {children}
      </motion.div>
    </section>
  );
}
