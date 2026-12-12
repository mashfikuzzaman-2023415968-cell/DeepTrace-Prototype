// PageHeader: optional Back, an optional eyebrow chip, the screen title (revealed word by word), an optional line under it.
// Full width: QuickExit lives in the shell's top bar.
import { motion, type Variants } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useContext, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMotion } from '../theme/motion';
import { cx } from './cx';
import { EyebrowContext } from './eyebrow';

/**
 * Props: the title, an optional subtitle, an optional eyebrow, an optional back handler (no handler, no Back button)
 * and optional decorative `art` (a core/graphics motif) shown beside the title from 768 px. Art is never content.
 */
export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  onBack?: () => void;
  art?: ReactNode;
}

const WORD: Variants = {
  hidden: { opacity: 0, y: '0.45em' },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

/** Top of a screen. The title is the page's only h1; a string title rises in word by word (a fade with reduced motion). */
export function PageHeader({ title, subtitle, eyebrow: own, onBack, art }: PageHeaderProps) {
  const { t } = useTranslation('core');
  const fromShell = useContext(EyebrowContext);
  const eyebrow = own ?? fromShell;
  const m = useMotion();
  const words = typeof title === 'string' ? title.split(' ') : null;
  return (
    <header className="pt-safe relative flex flex-col gap-2 pb-4">
      {art && <div aria-hidden="true" className="pointer-events-none absolute -top-2 right-0 hidden h-28 w-44 md:block">{art}</div>}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group -ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-input px-2 font-ui text-base text-primary"
        >
          <ArrowLeft aria-hidden size={20} className="transition-transform duration-200 group-hover:-translate-x-1" />
          {t('back')}
        </button>
      )}
      {eyebrow && (
        <span className="inline-flex items-center gap-2 self-start rounded-full border border-porcelain bg-surface/80 px-3 py-1 text-sm font-semibold text-primary shadow-soft">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-coral" />
          {eyebrow}
        </span>
      )}
      <motion.h1
        variants={m.stagger}
        initial={m.reduced ? false : 'hidden'}
        animate="show"
        className={cx('font-display text-[30px] font-bold leading-tight tracking-[-0.015em] text-ink md:text-[40px]', !!art && 'md:pr-48')}
      >
        {words
          ? words.map((w, i) => (
              <span key={i}>
                <motion.span variants={m.reduced ? undefined : WORD} className="inline-block">{w}</motion.span>
                {i < words.length - 1 && ' '}
              </span>
            ))
          : title}
      </motion.h1>
      {subtitle && <p className="font-ui text-base text-muted">{subtitle}</p>}
    </header>
  );
}
