import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { num } from '@/core/ui';

/** Horizontal bars in CSS: every bar carries its label and its number as text, so nothing is told by colour alone. */
export function BarChart({ title, bars, labelOf }: { title: string; bars: { key: string; n: number }[]; labelOf: (k: string) => string }) {
  const lang = useUi((s) => s.lang);
  const { t } = useTranslation('dashboard');
  const max = Math.max(1, ...bars.map((b) => b.n));
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-display text-xl font-semibold text-ink">{title}</figcaption>
      <ul className="flex flex-col gap-3" aria-label={title}>
        {bars.map((b) => (
          <li key={b.key} data-bar={b.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-base">
              <span className="text-ink">{labelOf(b.key)}</span>
              <span className="font-ui font-semibold text-ink">{t('cases', { n: num(b.n, lang) })}</span>
            </div>
            <div aria-hidden className="h-3 w-full rounded-full bg-primary-soft">
              <div className="h-3 rounded-full bg-primary" style={{ width: `${(b.n / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
