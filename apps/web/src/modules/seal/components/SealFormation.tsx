// Sanctuary Formation (Quiet Dawn brief 11): the shield's layers form around the evidence, one per real step.
// `formed` comes only from the seal screen's real stages, never from a timer: read and fingerprinted (the on-device
// check finished), locked and stored (written encrypted to this phone), time receipt (the server answered). A step
// still running shows as "Working on it"; one not reached stays open. Nothing animates a success before it happened.
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SanctuaryLayers } from '@/core/graphics';
import { cx } from '@/core/ui';

const STEPS = ['read', 'fingerprint', 'stored', 'receipt'] as const;

/** Props: how many steps are really done (0 to 4) and whether the next one is running now. */
export interface SealFormationProps { formed: number; working?: boolean; className?: string }

/** The four layers as a picture and as a list a screen reader can follow. */
export function SealFormation({ formed, working = false, className }: SealFormationProps) {
  const { t } = useTranslation('seal');
  return (
    <section
      aria-labelledby="seal-layers"
      className={cx('flex items-center gap-5 rounded-card border border-porcelain bg-clarity p-4 shadow-soft md:p-5', className)}
    >
      <SanctuaryLayers formed={formed} sealed={formed >= 3} className="h-28 w-24 shrink-0 md:h-32 md:w-28" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 id="seal-layers" className="font-display text-base font-semibold text-ink">{t('seal.layers.title')}</h2>
        <ol className="flex flex-col gap-1.5">
          {STEPS.map((s, i) => {
            const done = i < formed;
            const now = !done && working && i === formed;
            return (
              <li key={s} className={cx('flex items-center gap-2 text-sm', done ? 'text-ink' : 'text-muted')}>
                <span
                  aria-hidden="true"
                  className={cx(
                    'grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors duration-300',
                    done ? 'bg-primary text-surface' : now ? 'bg-lilac ring-2 ring-iris/40' : 'border border-edge bg-surface',
                  )}
                >
                  {done && <Check className="h-3 w-3" />}
                </span>
                <span className="min-w-0 flex-1">{t(`seal.layers.${s}`)}</span>
                <span className="sr-only">{done ? t('seal.layers.done') : now ? t('seal.layers.working') : t('seal.layers.waiting')}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
