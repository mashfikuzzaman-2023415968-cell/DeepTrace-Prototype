// Our promises (proposal 6.1): seven short lines, set as a ruled two-column list rather than a card grid.
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { PROMISES } from '../content';
import { Section } from './Section';

/** One column on a phone, two from 768 px. */
export function Promises() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <Section id="promises" title={t('promises.title')}>
      <ol className="grid border-t border-line md:grid-cols-2 md:gap-x-10">
        {PROMISES.map((p, i) => (
          <li key={p} className="flex gap-4 border-b border-line py-4">
            <span aria-hidden="true" className="w-6 shrink-0 font-display text-lg font-semibold text-primary">{num(i + 1, lang)}</span>
            <p className="text-base text-ink">{t(`promises.${p}`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
