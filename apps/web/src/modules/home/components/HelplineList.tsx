// The helplines of the proposal [12] as tap-to-call rows: ASCII digits in the href, the reader's digits on screen.
// Used by the footer (on night) and by /help (as cards, plus the Bangladesh Bank hotline).
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { HELPLINES } from '../content';
import { digits } from '../digits';
import { Source } from './Source';

/** Props: `cards` for the /help look (default: compact rows on night); `extra` lines appended after the helplines. */
export function HelplineList({ cards, extra = [] }: { cards?: boolean; extra?: { key: string; tel: string }[] }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <>
      <ul className={cx('flex flex-col', cards && 'gap-2')}>
        {[...HELPLINES, ...extra].map((h) => (
          <li key={h.tel}>
            <a
              href={`tel:${h.tel}`}
              className={cx(
                'flex items-center gap-3',
                cards ? 'min-h-14 rounded-card bg-surface px-4 py-3 shadow-soft' : 'min-h-11 text-surface',
              )}
            >
              <Phone aria-hidden size={cards ? 20 : 16} className={cx('shrink-0', cards ? 'text-primary' : 'text-accent')} />
              <span className={cx('flex-1', cards && 'text-base text-ink')}>{t(h.key)}</span>
              <span className={cx('font-semibold', cards && 'font-display text-xl text-primary')}>{digits(h.tel, lang)}</span>
            </a>
          </li>
        ))}
      </ul>
      <Source n={12} onNight={!cards} />
    </>
  );
}
