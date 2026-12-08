// "Your controls": the defaults table of proposal 6.7, so the survivor sees what is on and off before choosing.
import { useTranslation } from 'react-i18next';

const ROWS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'] as const;

/** A two-column list: capability and its default. */
export function ControlsTable() {
  const { t } = useTranslation('monitor');
  return (
    <section className="flex flex-col gap-3" aria-labelledby="controls-title">
      <h2 id="controls-title" className="font-display text-2xl font-semibold text-ink">{t('controls.title')}</h2>
      <dl className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="grid grid-cols-[1.2fr_1fr] gap-3 bg-primary-soft px-4 py-2 text-sm font-semibold text-primary">
          <dt>{t('controls.capability')}</dt>
          <dd>{t('controls.default')}</dd>
        </div>
        {ROWS.map((r) => (
          <div key={r} className="grid grid-cols-[1.2fr_1fr] gap-3 border-t border-line px-4 py-3 text-base">
            <dt className="text-ink">{t(`controls.${r}.k`)}</dt>
            <dd className="font-semibold text-ink">{t(`controls.${r}.v`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
