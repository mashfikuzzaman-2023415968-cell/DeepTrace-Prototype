// Section 7, the re-spread loop (spec 1.3): six stages; watching is opt-in, said in words, not only implied.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { LOOP_STEPS } from '../content';
import { Section } from './Section';

/** Six stages: stacked on a phone, six columns on desktop. */
export function LoopSteps() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  return (
    <Section id="loop" title={t('loop.title')} intro={t('loop.intro')}>
      <motion.ol
        variants={m.stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.1 }}
        className="grid gap-4 md:grid-cols-3 lg:grid-cols-6"
      >
        {LOOP_STEPS.map((s, i) => (
          <motion.li key={s} variants={m.reveal} className="flex flex-col gap-2 border-t-2 border-accent pt-4">
            <span className="font-ui text-sm font-semibold text-accent-ink">{num(i + 1, lang)}</span>
            <h3 className="font-display text-[19px] font-semibold text-ink">{t(`loop.${s}.title`)}</h3>
            <p className="text-base text-muted">{t(`loop.${s}.body`)}</p>
          </motion.li>
        ))}
      </motion.ol>
      <p className="self-start rounded-full bg-primary-soft px-4 py-2 text-base font-semibold text-primary">{t('loop.control')}</p>
    </Section>
  );
}
