// Section 2, hero (spec 7): a wide photo card (Dhaka at dusk, slow Ken Burns drift), then the promise as the page's
// only h1 in large type, the decision line, the sub line, two CTAs and the trust row, rising in one after another.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useMotion } from '@/core/theme/motion';
import { ButtonLink } from './ButtonLink';
import { Photo, PhotoCredit } from './Photo';

const TRUST = ['noName', 'noInstall', 'free', 'bangla'] as const;
const HERO = 'dhaka-lake-dusk.webp';

/** The hero: photo card on top, headline block below. */
export function HeroImageCard() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <section id="hero" data-section="hero" aria-labelledby="hero-title" className="px-3 pt-3 md:px-6 md:pt-6">
      <motion.div
        className="relative mx-auto h-[44svh] max-w-[1280px] overflow-hidden rounded-hero bg-night md:h-[62svh]"
        initial={m.reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <Photo file={HERO} eager kenBurns />
        <PhotoCredit file={HERO} className="absolute bottom-3 right-3 rounded-full bg-night px-3 py-1 text-surface opacity-80" />
      </motion.div>

      <motion.div
        className="mx-auto grid max-w-site gap-8 px-1 pb-6 pt-10 md:px-6 md:pt-14 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8"
        variants={m.stagger}
        initial="hidden"
        animate="show"
      >
        <div className="flex flex-col gap-4">
          <motion.p variants={m.reveal} className="font-display text-xl font-semibold text-ink md:text-2xl">
            {t('hero.overline')}
          </motion.p>
          <motion.h1
            variants={m.reveal}
            id="hero-title"
            className="max-w-[12ch] font-ui text-[48px] font-bold leading-[0.98] tracking-tight text-primary md:text-[96px]"
          >
            {t('hero.title')}
          </motion.h1>
          <motion.p variants={m.reveal} className="pt-2 font-display text-2xl text-accent-ink md:text-3xl">{t('hero.decision')}</motion.p>
          <motion.p variants={m.reveal} className="max-w-2xl text-lg text-muted md:text-xl">{t('hero.sub')}</motion.p>
          <motion.ul variants={m.reveal} aria-label={t('hero.trust.label')} className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-muted">
            {TRUST.map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                {t(`hero.trust.${k}`)}
              </li>
            ))}
          </motion.ul>
        </div>
        <motion.div variants={m.reveal} className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <ButtonLink to="/app" look="primary" className="w-full sm:w-auto">{t('nav.start')}</ButtonLink>
          <ButtonLink href="#how" look="outline" className="w-full sm:w-auto">{t('hero.see')}</ButtonLink>
        </motion.div>
      </motion.div>
    </section>
  );
}
