// The legend under the map, always visible (spec 8.2): each edge label by line style, colour AND words (spec 6.1:
// never colour alone), plus the "Earliest observed" chip and what it does not mean.
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EdgeLabel } from '@/core/contracts';
import { EDGE_STYLE } from '../lib/graph';

const LABELS: EdgeLabel[] = ['observed_forward', 'matching_copy', 'edited_copy', 'survivor_reported'];

/** The four line styles with their meaning, and the chip. */
export function MapLegend() {
  const { t } = useTranslation('spread');
  return (
    <section aria-labelledby="map-legend" className="rounded-card border border-line bg-surface p-4">
      <h2 id="map-legend" className="mb-3 font-ui text-base font-semibold text-ink">{t('map.legend')}</h2>
      <ul className="flex flex-col gap-3">
        {LABELS.map((l) => (
          <li key={l} className="flex items-start gap-3">
            <svg aria-hidden="true" width="52" height="20" className="mt-0.5 shrink-0 rounded-md bg-night">
              <line x1="6" y1="10" x2="46" y2="10" stroke={EDGE_STYLE[l].stroke} strokeWidth="3" strokeDasharray={EDGE_STYLE[l].dash} strokeLinecap="round" />
            </svg>
            <span className="flex flex-col">
              <span className="font-ui text-base font-medium text-ink">{t(`map.edge.${l}`)}</span>
              <span className="font-ui text-sm text-muted">{t(`map.edgeHelp.${l}`)}</span>
            </span>
          </li>
        ))}
        <li className="flex items-center gap-3">
          <span className="inline-flex w-[52px] shrink-0 justify-center">
            <span className="inline-flex rounded-full border border-coral bg-surface px-2 py-1 text-accent-ink">
              <Star aria-hidden size={12} />
            </span>
          </span>
          <span className="flex flex-col">
            <span className="font-ui text-base font-medium text-ink">{t('map.earliest')}</span>
            <span className="font-ui text-sm text-muted">{t('map.earliestHelp')}</span>
          </span>
        </li>
      </ul>
    </section>
  );
}
