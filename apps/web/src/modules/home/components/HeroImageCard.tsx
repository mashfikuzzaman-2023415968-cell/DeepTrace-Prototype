// Section 2, hero (spec 7): a full-bleed rounded art card (kantha SVG until photographs are approved), the promise
// as the page's only h1, the decision line, two CTAs and the trust row.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useMotion } from '@/core/theme/motion';
import { ButtonLink } from './ButtonLink';
import { KanthaPattern } from './KanthaPattern';

const TRUST = ['noName', 'noInstall', 'free', 'bangla'] as const;

/** The hero card. The art scales 1.04 to 1.0 on load, unless the reader asked for reduced motion. */
export function HeroImageCard() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <section id="hero" data-section="hero" aria-labelledby="hero-title" className="px-2 pt-2 md:px-4">
      <div className="relative mx-auto flex min-h-[72svh] max-w-[1440px] overflow-hidden rounded-hero md:min-h-[88svh]">
        <motion.div
          className="absolute inset-0"
          initial={m.reduced ? false : { scale: 1.04 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <KanthaPattern className="h-full w-full" />
        </motion.div>
        {/* dark-green gradient so white text keeps its contrast over any art */}
        <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(to top, var(--primary-hover) 30%, transparent 95%)' }} />
        <div className="relative mt-auto flex w-full max-w-site flex-col gap-4 p-5 text-surface md:p-12 lg:mx-auto">
          <p className="text-base font-medium text-primary-soft">{t('hero.overline')}</p>
          <h1 id="hero-title" className="max-w-4xl font-display text-[38px] font-bold leading-[1.1] md:text-[72px]">
            {t('hero.title')}
          </h1>
          <p className="font-display text-2xl text-accent md:text-3xl">{t('hero.decision')}</p>
          <p className="max-w-2xl text-lg text-primary-soft">{t('hero.sub')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="/app" look="light" className="w-full sm:w-auto">{t('nav.start')}</ButtonLink>
            <ButtonLink href="#how" look="outlineLight" className="w-full sm:w-auto">{t('hero.see')}</ButtonLink>
          </div>
          <ul aria-label={t('hero.trust.label')} className="flex flex-wrap gap-2 pt-2">
            {TRUST.map((k) => (
              <li key={k} className="rounded-full border border-primary-soft px-3 py-1 text-sm text-surface">
                {t(`hero.trust.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
