// The signature moment after sealing (spec 6.4, `sealLock`): the fingerprint path draws itself, the shackle closes
// on a spring, then the chip "Sealed · 12:41" pops. At most 1.4 s; with reduced motion it shows its end state at once.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { useMotion } from '@/core/theme/motion';
import { StatusBadge, time } from '@/core/ui';

interface SealMomentProps {
  /** When the evidence was sealed (an ISO date). */
  at: string;
  /** The first characters of the fingerprint. */
  fingerprint: string;
}

/** The lock, the chip and the fingerprint line. */
export function SealMoment({ at, fingerprint }: SealMomentProps) {
  const { t } = useTranslation(['seal', 'core']);
  const lang = useUi((s) => s.lang);
  const { sealLock } = useMotion();
  const chip = `${t('core:status.sealed')} · ${time(at, lang)}`; // "Sealed · 12:41"
  const line = `${t('seal.fingerprint')} ${fingerprint}…`;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <motion.svg
        viewBox="0 0 96 96"
        aria-hidden="true"
        className="h-36 w-36"
        initial="hidden"
        animate="show"
      >
        <motion.path
          d="M32 46V32a16 16 0 0 1 32 0v14"
          fill="none"
          strokeWidth={6}
          strokeLinecap="round"
          className="stroke-ink"
          variants={sealLock.shackle}
        />
        <rect x={20} y={46} width={56} height={38} rx={10} className="fill-primary" />
        <motion.path
          d="M36 64a12 12 0 0 1 24 0v8M42 64a6 6 0 0 1 12 0v8M48 64v12"
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          className="stroke-primary-soft"
          variants={sealLock.path}
        />
      </motion.svg>
      <motion.div variants={sealLock.chip}>
        <StatusBadge tone="success" className="text-sm">{chip}</StatusBadge>
      </motion.div>
      <p className="break-all font-ui text-base text-muted">{line}</p>
    </div>
  );
}
