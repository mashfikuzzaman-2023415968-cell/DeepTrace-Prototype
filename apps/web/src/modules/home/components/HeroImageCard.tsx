// Section 2, hero (spec 7): a rounded deep-green card with the trace art (a sealed original and its copies stitched
// back to it), the promise as the page's only h1, the decision line, two CTAs and the trust row.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useMotion } from '@/core/theme/motion';
import { ButtonLink } from './ButtonLink';
import { HeroArt } from './HeroArt';

const TRUST = ['noName', 'noInstall', 'free', 'bangla'] as const;

/** The hero card. Text rises in one line after another; the art animates unless reduced motion is asked for. */
export function HeroImageCard() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <section id="hero" data-section="hero" aria-labelledby="hero-title" className="px-2 pt-2 md:px-4">
      <div
        className="relative mx-auto max-w-[1440px] overflow-hidden rounded-hero bg-primary-hover"
        style={{ backgroundImage: 'radial-gradient(ellipse at 85% 20%, var(--primary) 0%, transparent 60%), radial-gradient(ellipse at 10% 100%, var(--primary) 0%, transparent 55%)' }}
      >
        {/* faint stitch grid, the kantha texture, kept quiet so the art and text lead */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(var(--primary-soft) 1px, transparent 1.5px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative mx-auto grid max-w-site items-center gap-6 px-5 pb-10 pt-12 text-surface md:px-12 md:py-20 lg:min-h-[78svh] lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div className="flex flex-col gap-5" variants={m.stagger} initial="hidden" animate="show">
            <motion.p variants={m.reveal} className="flex items-center gap-2 text-base font-medium text-primary-soft">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
              {t('hero.overline')}
            </motion.p>
            <motion.h1 variants={m.reveal} id="hero-title" className="max-w-[560px] font-display text-[40px] font-bold leading-[1.08] md:text-[64px]">
              {t('hero.title')}
            </motion.h1>
            <motion.p variants={m.reveal} className="font-display text-2xl text-accent md:text-3xl">{t('hero.decision')}</motion.p>
            <motion.p variants={m.reveal} className="max-w-xl text-lg text-primary-soft">{t('hero.sub')}</motion.p>
            <motion.div variants={m.reveal} className="flex flex-col gap-3 pt-1 sm:flex-row">
              <ButtonLink to="/app" look="light" className="w-full sm:w-auto">{t('nav.start')}</ButtonLink>
              <ButtonLink href="#how" look="outlineLight" className="w-full sm:w-auto">{t('hero.see')}</ButtonLink>
            </motion.div>
            <motion.ul variants={m.reveal} aria-label={t('hero.trust.label')} className="flex flex-wrap gap-2 pt-1">
              {TRUST.map((k) => (
                <li key={k} className="rounded-full border border-primary-soft px-3 py-1 text-sm text-surface">
                  {t(`hero.trust.${k}`)}
                </li>
              ))}
            </motion.ul>
          </motion.div>
          <HeroArt className="mx-auto w-full max-w-[360px] lg:max-w-[560px]" />
        </div>
      </div>
    </section>
  );
}
