// Section 3, highlights (spec 7): 7 tall cards in a CSS scroll-snap row, each with an original illustration of what it
// says (HighlightArt; the last keeps HeroArt), on the brand tones alternating dark and light (Quiet Dawn D23). Swipe or
// drag; with a keyboard, Left and Right move focus card to card. The dots follow the scroll position.
import { motion } from 'framer-motion';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CARD_TONES, cx, num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { useMotion } from '@/core/theme/motion';
import { HIGHLIGHTS } from '../content';
import { HeroArt } from './HeroArt';
import { HighlightArt } from './HighlightArt';
import { Section } from './Section';
import { Source } from './Source';

/** Each card's surface, alternating dark and light. Dark ones keep a solid base under the gradient (axe measures it). */
const TONE: Record<string, { bg: string; dark: boolean }> = {
  seal: { bg: 'bg-primary bg-midnight', dark: true },
  signals: { bg: cx('border bg-clarity', CARD_TONES.clarity), dark: false },
  spread: { bg: 'bg-night', dark: true },
  route: { bg: cx('border bg-embrace', CARD_TONES.embrace), dark: false },
  before: { bg: 'bg-primary bg-blue-hour', dark: true },
  followup: { bg: cx('border', CARD_TONES.sanctuary), dark: false },
  control: { bg: 'bg-night', dark: true },
};

/** One card: number and title, the illustration, the text and the link. */
function HighlightCard({ h, i }: { h: (typeof HIGHLIGHTS)[number]; i: number }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const { bg, dark } = TONE[h.id] ?? TONE.control;
  return (
    <a
      href={`#${h.to}`}
      data-card={h.id}
      className={cx('flex h-[460px] flex-col overflow-hidden rounded-hero p-6 shadow-soft md:h-[520px]', bg, dark ? 'text-surface' : 'text-ink')}
    >
      <div className="flex flex-col gap-2">
        <span aria-hidden="true" className={cx('text-sm font-semibold', dark ? 'text-periwinkle' : 'text-iris-ink')}>{num(i + 1, lang, { minimumIntegerDigits: 2 })}</span>
        <h3 className="font-display text-[24px] font-semibold leading-tight md:text-[28px]">{t(`hl.${h.id}.title`)}</h3>
      </div>
      <div aria-hidden="true" className="flex min-h-0 flex-1 items-center justify-center py-3 transition-transform duration-700 ease-out group-hover:scale-[1.03]">
        {h.id === 'control' ? <HeroArt className="h-full max-h-[240px] w-auto" /> : <HighlightArt id={h.id} dark={dark} />}
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-base">{t(`hl.${h.id}.body`)}</p>
        {h.ref && <Source n={h.ref} onNight={dark} className={dark ? 'text-surface/80' : undefined} />}
        <span className={cx('pt-1 font-semibold underline-offset-4 group-hover:underline', !dark && 'text-primary')}>{t('hl.more')}</span>
      </div>
    </a>
  );
}

/** The highlights row. Each card links to the section that explains it. */
export function HighlightsCarousel() {
  const { t } = useTranslation('home');
  const m = useMotion();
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
            <HighlightCard h={h} i={i} />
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
