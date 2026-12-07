// Section 3, highlights (spec 7): 7 cards in a CSS scroll-snap row. Swipe or drag; with a keyboard, Left and Right
// move focus card to card. The dots follow the scroll position. No arrow buttons today (cut line, plan.md).
import { motion } from 'framer-motion';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { useMotion } from '@/core/theme/motion';
import { HIGHLIGHTS } from '../content';
import { Section } from './Section';
import { Source } from './Source';

/** The highlights row. Each card links to the section that explains it. */
export function HighlightsCarousel() {
  const { t } = useTranslation('home');
  const m = useMotion();
  const lang = useUi((s) => s.lang);
  const row = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const cards = () => Array.from(row.current?.querySelectorAll<HTMLAnchorElement>('a[data-card]') ?? []);
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const list = cards();
    const i = list.indexOf(document.activeElement as HTMLAnchorElement);
    const next = list[Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))];
    if (next) {
      e.preventDefault();
      next.focus();
      next.scrollIntoView({ behavior: m.reduced ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' });
    }
  };
  const onScroll = () => {
    const el = row.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setActive(max <= 0 ? 0 : Math.round((el.scrollLeft / max) * (HIGHLIGHTS.length - 1)));
  };

  return (
    <Section id="highlights" title={t('hl.title')} intro={t('hl.hint')}>
      <ul
        ref={row}
        onKeyDown={onKey}
        onScroll={onScroll}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"
      >
        {HIGHLIGHTS.map((h, i) => (
          <motion.li key={h.id} {...m.lift} className="w-[85%] shrink-0 snap-start rounded-card sm:w-[60%] md:w-[40%] lg:w-[27%]">
            <a
              href={`#${h.to}`}
              data-card={h.id}
              className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-soft"
            >
              <span aria-hidden="true" className="font-display text-3xl font-bold text-accent-ink">{num(i + 1, lang, { minimumIntegerDigits: 2 })}</span>
              <h3 className="font-display text-[19px] font-semibold leading-snug text-ink md:text-[22px]">{t(`hl.${h.id}.title`)}</h3>
              <p className="text-base text-muted">{t(`hl.${h.id}.body`)}</p>
              {h.ref && <Source n={h.ref} />}
              <span className="mt-auto font-semibold text-primary">{t('hl.more')}</span>
            </a>
          </motion.li>
        ))}
      </ul>
      <div aria-hidden="true" className="flex justify-center gap-2">
        {HIGHLIGHTS.map((h, i) => (
          <span key={h.id} className={cx('h-2 rounded-full transition-all', i === active ? 'w-6 bg-primary' : 'w-2 bg-edge')} />
        ))}
      </div>
    </Section>
  );
}
