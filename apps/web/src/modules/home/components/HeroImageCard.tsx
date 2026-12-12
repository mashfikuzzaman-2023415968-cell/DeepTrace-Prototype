// Section 2, hero (spec 7; Quiet Dawn brief 9): an editorial split. The promise as the page's only h1, the motto,
// the sub line, the two calls to action and the trust row on the left (45 %); on the right (55 %) an original
// composition on the First Light mesh: Sanctuary Layers around the team's mark, the Coral Thread flowing through,
// and Trace Fragments suspended in the light. Phones stack it, text and calls to action first.
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark, CoralThread, MeshBackdrop, SanctuaryLayers, TraceFragments } from '@/core/graphics';
import { useMotion } from '@/core/theme/motion';
import { ButtonLink } from './ButtonLink';

const TRUST = ['noName', 'noInstall', 'free', 'bangla'] as const;

/** The art panel: decorative only (aria-hidden pieces); its loops pause offscreen and stop with reduced motion. */
function HeroComposition() {
  const m = useMotion();
  return (
    <motion.div
      className="relative h-[300px] overflow-hidden rounded-hero border border-surface/70 shadow-lift sm:h-[380px] lg:h-[560px]"
      initial={m.reduced ? false : { opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <MeshBackdrop tone="first-light" grain />
      <CoralThread flow draw className="absolute inset-x-0 top-[48%] h-[34%] w-full -translate-y-1/2 opacity-90" />
      <TraceFragments float count={7} className="absolute left-[6%] top-[8%] h-[30%] w-[26%] opacity-80" />
      <TraceFragments float count={5} className="absolute bottom-[6%] right-[6%] h-[24%] w-[22%] opacity-70" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="relative h-[78%] max-h-[440px] w-auto" style={{ aspectRatio: '220 / 240' }}>
          <SanctuaryLayers document={false} className="absolute inset-0 h-full w-full drop-shadow-[0_18px_40px_rgb(15_53_102/0.18)]" />
          <div className="absolute inset-0 grid place-items-center pb-[6%]">
            <BrandMark size={136} bare reveal={!m.reduced} className="scale-[0.8] sm:scale-100" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/** The hero: words and actions first, the composition beside them (below them on phones). */
export function HeroImageCard() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <section id="hero" data-section="hero" aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-0 opacity-60"><MeshBackdrop tone="first-light" still /></div>
      <div className="relative mx-auto grid max-w-site items-center gap-10 px-4 pb-12 pt-8 md:px-6 md:pt-14 lg:grid-cols-[45fr_55fr] lg:gap-14 lg:px-8 lg:pb-20">
        <motion.div className="flex flex-col gap-5" variants={m.stagger} initial="hidden" animate="show">
          <motion.p variants={m.reveal} className="inline-flex w-fit items-center gap-2 rounded-full border border-porcelain bg-surface/85 px-3 py-1.5 text-sm font-semibold text-iris-ink shadow-soft">
            <span aria-hidden className="h-2 w-2 rounded-[2px] bg-coral" />
            {t('hero.motto')}
          </motion.p>
          <motion.h1
            variants={m.reveal}
            id="hero-title"
            className="font-display text-[40px] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px] lg:text-[64px]"
          >
            {t('hero.title')}
          </motion.h1>
          <motion.p variants={m.reveal} className="text-sm font-medium text-coral-ink">{t('hero.overline')}</motion.p>
          <motion.p variants={m.reveal} className="max-w-xl text-lg text-muted md:text-xl">{t('hero.sub')}</motion.p>
          <motion.div variants={m.reveal} className="flex flex-col gap-3 pt-1 sm:flex-row">
            <ButtonLink to="/app" look="primary" className="w-full shadow-lift sm:w-auto">
              {t('nav.start')}
              <ArrowRight aria-hidden size={18} />
            </ButtonLink>
            <ButtonLink href="#how" look="outline" className="w-full sm:w-auto">{t('hero.see')}</ButtonLink>
          </motion.div>
          <motion.ul variants={m.reveal} aria-label={t('hero.trust.label')} className="flex flex-wrap gap-2 pt-1">
            {TRUST.map((k) => (
              <li key={k} className="inline-flex items-center gap-2 rounded-full bg-surface/85 px-3 py-1 text-sm text-ink shadow-soft">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-iris" />
                {t(`hero.trust.${k}`)}
              </li>
            ))}
          </motion.ul>
        </motion.div>
        <HeroComposition />
      </div>
    </section>
  );
}
