// Section 3, highlights (spec 7): 7 tall photo cards in a CSS scroll-snap row (the last one is the seal art). Swipe or drag; with a keyboard, Left and Right
// move focus card to card. The dots follow the scroll position. No arrow buttons today (cut line, plan.md).
import { motion } from 'framer-motion';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { useMotion } from '@/core/theme/motion';
import { HIGHLIGHTS } from '../content';
import { HeroArt } from './HeroArt';
import { Photo, PhotoCredit } from './Photo';
import { Section } from './Section';
import { Source } from './Source';

/** Photo per card (spec 7.1 slots); a card without one shows the seal art instead. */
const PHOTO: Record<string, string> = {
  seal: 'hand-phone.webp', signals: 'rain-window.webp', spread: 'rickshaw-art.webp', route: 'campus-corridor.webp',
  before: 'nakshi-kantha.webp', followup: 'tea-garden.webp',
};
// night at 75% then clear: white text stays readable on any photo (token colour, no raw values)
const SHADE = 'linear-gradient(to bottom, color-mix(in srgb, var(--night) 72%, transparent) 0%, transparent 38%, transparent 50%, color-mix(in srgb, var(--night) 85%, transparent) 100%)';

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
          <motion.li key={h.id} {...m.lift} className="group w-[85%] shrink-0 snap-start sm:w-[60%] md:w-[40%] lg:w-[29%]">
            <a
              href={`#${h.to}`}
              data-card={h.id}
              className="relative flex h-[460px] flex-col justify-between overflow-hidden rounded-hero bg-primary-hover p-6 text-surface shadow-soft md:h-[520px]"
            >
              {PHOTO[h.id] ? (
                <div aria-hidden="true" className="absolute inset-0">
                  <Photo file={PHOTO[h.id]} className="transition-transform duration-700 ease-out group-hover:scale-105" />
                  <div className="absolute inset-0" style={{ background: SHADE }} />
                </div>
              ) : (
                <HeroArt className="absolute left-1/2 top-[14%] w-[82%] -translate-x-1/2" />
              )}
              <div className="relative flex flex-col gap-2">
                <span aria-hidden="true" className="text-sm font-semibold text-primary-soft">{num(i + 1, lang, { minimumIntegerDigits: 2 })}</span>
                <h3 className="font-display text-[24px] font-semibold leading-tight md:text-[28px]">{t(`hl.${h.id}.title`)}</h3>
              </div>
              <div className="relative flex flex-col gap-2">
                <p className="text-base">{t(`hl.${h.id}.body`)}</p>
                {h.ref && <Source n={h.ref} onNight className="text-primary-soft" />}
                <span className="pt-1 font-semibold underline-offset-4 group-hover:underline">{t('hl.more')}</span>
                {PHOTO[h.id] && <PhotoCredit file={PHOTO[h.id]} className="text-primary-soft" />}
              </div>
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
