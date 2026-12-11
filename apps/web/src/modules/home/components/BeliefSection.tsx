// "Not your fault" band after the hero: the line survivors most need first (proposal Appendix C), a short letter,
// three promises with drawn checks, then a slow band of affirmations. Decorative motion stops with reduced motion.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useMotion } from '@/core/theme/motion';

const CHECKS = ['c1', 'c2', 'c3'] as const;
const WORDS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'] as const;
const TINTS = ['bg-mint', 'bg-peach', 'bg-sun', 'bg-primary-soft', 'bg-peach', 'bg-mint'];

/** Draws a path once when it scrolls into view (end state at once with reduced motion). */
function Draw({ d, className, delay = 0 }: { d: string; className?: string; delay?: number }) {
  const { reduced } = useMotion();
  return (
    <motion.path
      d={d}
      className={className}
      fill="none"
      strokeLinecap="round"
      initial={{ pathLength: reduced ? 1 : 0 }}
      whileInView={{ pathLength: 1 }}
      viewport={{ once: true }}
      transition={{ duration: reduced ? 0 : 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}

/** The belief section and the affirmation band under it. */
export function BeliefSection() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <section id="belief" data-section="belief" aria-labelledby="belief-title" className="scroll-mt-20 overflow-hidden bg-paper">
      <motion.div
        variants={m.stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className="mx-auto grid max-w-site items-center gap-10 px-4 py-14 md:grid-cols-2 md:px-6 md:py-20 lg:px-8"
      >
        <motion.div variants={m.reveal} className="flex flex-col gap-5">
          <p className="text-sm font-medium text-accent-ink">{t('belief.eyebrow')}</p>
          <h2 id="belief-title" className="font-display text-[32px] font-semibold leading-tight text-ink md:text-[48px]">
            {t('belief.a')}{' '}
            <span className="relative inline-block whitespace-nowrap text-primary">
              {t('belief.mark')}
              <svg aria-hidden viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full">
                <Draw d="M3 14 C 50 4, 120 4, 197 10" className="stroke-coral [stroke-width:5]" delay={0.3} />
              </svg>
            </span>
            {t('belief.b')}
          </h2>
          <p className="max-w-prose text-lg text-muted">{t('belief.body')}</p>
          <ul className="flex flex-col gap-3">
            {CHECKS.map((c, i) => (
              <motion.li key={c} variants={m.reveal} className="flex items-center gap-3 text-base text-ink">
                <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7 shrink-0 rounded-full bg-mint p-1">
                  <Draw d="M5 12.5l4.5 4.5L19 7.5" className="stroke-primary [stroke-width:2.5]" delay={0.5 + i * 0.25} />
                </svg>
                {t(`belief.${c}`)}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* A short letter on lined paper, slightly tilted like a note left for someone. */}
        <motion.figure
          variants={m.reveal}
          whileHover={m.reduced ? undefined : { rotate: 0, y: -4 }}
          className="relative mx-auto w-full max-w-md -rotate-1 rounded-card border border-line bg-surface p-7 shadow-lift [background-image:repeating-linear-gradient(transparent,transparent_31px,var(--line)_31px,var(--line)_32px)] [background-position:0_20px]"
        >
          <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 rounded-sm bg-sun opacity-90" />
          <blockquote className="flex flex-col gap-8 font-display text-lg leading-8 text-ink">
            <p>{t('belief.letter1')}</p>
            <p>{t('belief.letter2')}</p>
            <p>{t('belief.letter3')}</p>
          </blockquote>
          <figcaption className="mt-4 text-right font-display text-base text-primary">{t('belief.sign')}</figcaption>
        </motion.figure>
      </motion.div>

      {/* Affirmations drift past; the row is doubled so the loop has no seam. Hidden from screen readers (repeats). */}
      <div aria-hidden className="border-y border-line bg-surface py-4">
        <div className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
          {[...WORDS, ...WORDS].map((w, i) => (
            <span key={i} className={`whitespace-nowrap rounded-full px-5 py-2 font-display text-lg text-ink ${TINTS[i % TINTS.length]}`}>
              {t(`belief.${w}`)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
