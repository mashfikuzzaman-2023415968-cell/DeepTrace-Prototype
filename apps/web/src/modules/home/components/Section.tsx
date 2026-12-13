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
  title: ReactNode;
  intro?: ReactNode;
  tone?: 'paper' | 'night';
  /** Optional short line above the title (Guided Clarity hero). */
  eyebrow?: string;
  /** Optional illustration beside the title from 768 px (decorative; hidden on phones to keep the hero compact). */
  art?: ReactNode;
  /** Optional soft gradient behind the hero only (never behind dense text); a Tailwind background class. */
  backdrop?: string;
  /** Optional row under the intro (actions, a disclaimer). */
  after?: ReactNode;
  children: ReactNode;
}

/** A full-width band with a 1200 px content column. The title, then the content, fade up as they scroll in; card lists
 *  inside use Stagger so their cards follow one by one. Reveal only fades and lifts: the content is always in the DOM. */
export function Section({ id, title, intro, tone = 'paper', eyebrow, art, backdrop, after, children }: SectionProps) {
  const m = useMotion();
  return (
    <section
      id={id}
      data-section={id}
      aria-labelledby={`${id}-title`}
      className={cx('relative scroll-mt-20 overflow-clip', tone === 'night' ? 'bg-night text-surface' : 'bg-paper text-ink')}
    >
      {backdrop && <div aria-hidden className={cx('pointer-events-none absolute inset-x-0 top-0 h-[560px] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]', backdrop)} />}
      {tone === 'night' && <JamdaniLattice tone="periwinkle" className="pointer-events-none absolute inset-x-0 top-0 h-48 w-full opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />}
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.05 }}
        variants={m.stagger}
        className="relative mx-auto flex max-w-site flex-col gap-6 px-4 py-14 md:px-6 md:py-20 lg:px-8"
      >
        {/* The title arrives first, then the content (0.06 s later, from the stagger above). */}
        <motion.div variants={m.reveal} className={cx(!!art && 'grid items-center gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]')}>
          <div className="flex max-w-app flex-col gap-3">
            {/* The Coral Thread in miniature: one short gradient stroke marks every section title. */}
            <span aria-hidden className="h-1 w-12 rounded-full bg-coral-thread" />
            {eyebrow && <p className={cx('text-sm font-semibold', tone === 'night' ? 'text-periwinkle' : 'text-accent-ink')}>{eyebrow}</p>}
            <h2 id={`${id}-title`} className="font-display text-[28px] font-bold leading-tight tracking-[-0.015em] md:text-[40px]">
              {title}
            </h2>
            {intro && <p className={cx('text-base', tone === 'night' ? 'text-night-muted' : 'text-muted')}>{intro}</p>}
            {after}
          </div>
          {art && <div className="hidden justify-center md:flex">{art}</div>}
        </motion.div>
        <motion.div variants={m.reveal} className="flex flex-col gap-6">{children}</motion.div>
      </motion.div>
    </section>
  );
}
