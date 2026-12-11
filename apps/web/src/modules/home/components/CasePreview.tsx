// The Overview's main visual: a fictional case (scenario S1's shape) as a timeline, from the first sealed screenshot
// to the next check-in. Every line is a string, never real data; the simulated partner reply carries the badge.
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx, SimulatedBadge, StatusBadge } from '@/core/ui';
import { TIMELINE } from '../content';

const STAGES = ['seal', 'prove', 'help'] as const;

/** The case timeline panel. */
export function CasePreview() {
  const { t } = useTranslation('home');
  return (
    <figure data-preview="case" aria-labelledby="preview-title" className="flex flex-col overflow-hidden rounded-hero border border-line bg-surface shadow-soft">
      <div className="flex flex-col gap-4 border-b border-line px-5 py-5 md:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="info">{t('ov.preview.label')}</StatusBadge>
          <span className="text-sm tabular-nums text-muted">{t('ov.preview.code')}</span>
        </div>
        <h2 id="preview-title" className="font-display text-[22px] font-semibold leading-tight text-ink md:text-[28px]">{t('ov.preview.title')}</h2>
        <ol aria-label={t('ov.preview.title')} className="grid grid-cols-3 gap-2">
          {STAGES.map((s) => (
            <li key={s} className="flex flex-col gap-1.5">
              <span aria-hidden="true" className="h-1.5 rounded-full bg-primary" />
              <span className="text-sm font-semibold text-ink">{t(`ov.preview.stage.${s}`)}</span>
            </li>
          ))}
        </ol>
      </div>

      <ol className="flex flex-col px-5 py-6 md:px-8">
        {TIMELINE.map((e, i) => (
          <li key={e.id} data-event={e.id} className="grid grid-cols-[1.25rem_1fr] gap-x-4 md:grid-cols-[7.5rem_1.25rem_1fr]">
            <span className="hidden pt-0.5 text-sm tabular-nums text-muted md:block">{t(`ov.preview.${e.id}.t`)}</span>
            <span aria-hidden="true" className="relative flex justify-center">
              {i < TIMELINE.length - 1 && <span className="absolute bottom-0 top-6 w-px bg-line" />}
              <span
                className={cx(
                  'relative mt-1 flex h-5 w-5 items-center justify-center rounded-full',
                  e.next ? 'border-2 border-coral bg-surface' : 'bg-primary text-surface',
                )}
              >
                {!e.next && <Check size={12} strokeWidth={3} />}
              </span>
            </span>
            <div className={cx('flex flex-col gap-1', i < TIMELINE.length - 1 && 'pb-6')}>
              <span className="text-sm tabular-nums text-muted md:hidden">{t(`ov.preview.${e.id}.t`)}</span>
              <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {e.next && <span className="text-sm font-semibold text-ink">{t('ov.preview.next')} ·</span>}
                {t(`ov.preview.${e.id}.title`)}
                {e.demo && <SimulatedBadge />}
              </p>
              <p className="text-base text-muted">{t(`ov.preview.${e.id}.body`)}</p>
            </div>
          </li>
        ))}
      </ol>

      <figcaption className="border-t border-line bg-paper px-5 py-3 text-sm text-muted md:px-8">{t('ov.preview.note')}</figcaption>
    </figure>
  );
}
