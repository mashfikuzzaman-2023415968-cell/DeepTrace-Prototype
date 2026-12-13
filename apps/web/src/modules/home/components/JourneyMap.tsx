// The selected workflow as one journey map (proposal 6.0, shortlisted [43]): six illustrated stops on a winding trail,
// the A-F idea chips that light up the stops they power, and a popup with each step in full. Desktop (1024 px up): the
// stops sit on a 1000x400 map. Below that: a zig-zag column whose trail is measured from the real boxes.
// The loops pause offscreen and behind the popup; reduced motion shows everything still.
import * as RadixDialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { useMotion } from '@/core/theme/motion';
import { Button, cx, num } from '@/core/ui';
import { IDEAS, JOURNEY, TRAIL, smoothPath } from '../content';
import { JourneyArt } from './JourneyArt';
import { Section } from './Section';
import { Source } from './Source';
import './journey.css';

type Idea = (typeof IDEAS)[number];
const DESKTOP_TRAIL = smoothPath(TRAIL);
const WIDE = '(min-width: 1024px)';
const isWide = () => typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches;

/** The "Six steps" section: header, journey map, idea chips and the step popup. */
export function JourneyMap() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const m = useMotion();
  const [open, setOpen] = useState<number | null>(null);
  const opener = useRef(0);
  const [idea, setIdea] = useState<Idea | null>(null);
  const [inView, setInView] = useState(true);
  const [phoneTrail, setPhoneTrail] = useState<{ d: string; w: number; h: number } | null>(null);
  const mapRef = useRef<HTMLOListElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stopRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const paused = !inView || open !== null;

  // Pause every loop while the map is offscreen.
  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The travelling dot is SMIL, which CSS cannot pause.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg?.pauseAnimations) return;
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [paused]);

  // Below 1024 px the stops flow in a zig-zag column: run the trail through their real centres, again on resize.
  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const measure = () => {
      if (isWide()) return setPhoneTrail(null);
      const box = el.getBoundingClientRect();
      const pts = stopRefs.current.flatMap((b) => {
        if (!b) return [];
        const r = b.getBoundingClientRect();
        return [[r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] as [number, number]];
      });
      setPhoneTrail({ d: smoothPath(pts), w: box.width, h: box.height });
    };
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const steps = (c: Idea) => JOURNEY.flatMap((s, i) => (s.ideas.includes(c) ? [num(i + 1, lang)] : []));
  const pick = (c: Idea) => {
    const next = idea === c ? null : c;
    setIdea(next);
    // On a phone the matching stop may be far down: bring the first one into view.
    if (next && !isWide()) {
      const first = JOURNEY.findIndex((s) => s.ideas.includes(next));
      stopRefs.current[first]?.scrollIntoView({ behavior: m.reduced ? 'auto' : 'smooth', block: 'center' });
    }
  };
  const trail = phoneTrail ? phoneTrail.d : DESKTOP_TRAIL;

  return (
    <Section
      id="selected"
      title={
        <>
          {t('selected.titleA')}
          <em className={cx('text-accent-ink', lang === 'bn' && 'not-italic')}>{t('selected.titleEm')}</em>
          {t('selected.titleB')}
        </>
      }
      intro={t('selected.intro')}
      after={
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-muted">{t('core:prototypeNote')}</span>
          <Source n={43} />
        </p>
      }
    >
      <motion.div
        className="jm"
        data-focus={idea ?? undefined}
        initial={m.reduced ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.25 }}
      >
        <div className={cx('relative', paused && 'jm-paused')}>
          {/* The trail: dashed, marching, with a navy dot travelling it. Drawn in once, left to right. */}
          <svg
            ref={svgRef}
            aria-hidden="true"
            viewBox={phoneTrail ? `0 0 ${phoneTrail.w} ${phoneTrail.h}` : '0 0 1000 400'}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <clipPath id="jm-reveal">
                <motion.rect
                  x="-20"
                  y="-20"
                  height="10000"
                  variants={{ hidden: { width: 0 }, show: { width: 10000, transition: { duration: 1.4, ease: 'easeInOut' } } }}
                  width={10000}
                />
              </clipPath>
            </defs>
            <g clipPath={phoneTrail ? undefined : 'url(#jm-reveal)'}>
              <path id="jm-road" d={trail} fill="none" stroke="var(--coral)" strokeWidth="1.8" strokeDasharray="7 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="jm-trail" />
            </g>
            {!m.reduced && (
              <circle r={phoneTrail ? 6 : 7} fill="var(--primary)" vectorEffect="non-scaling-stroke">
                <animateMotion key={trail} dur="12s" repeatCount="indefinite" path={trail} />
              </circle>
            )}
          </svg>

          <ol
            ref={mapRef}
            data-testid="journey-stops"
            className="relative flex flex-col gap-8 py-2 lg:block lg:aspect-[1000/400] lg:py-0"
          >
            {JOURNEY.map((s, i) => {
              const hit = !!idea && s.ideas.includes(idea);
              return (
                <li
                  key={s.key}
                  style={{ '--x': `${s.x / 10}%`, '--y': `${s.y / 4}%` } as CSSProperties}
                  className={cx(
                    'w-[62%] max-w-[420px] lg:absolute lg:left-[var(--x)] lg:top-[var(--y)] lg:w-[clamp(132px,15vw,168px)] lg:max-w-none lg:-translate-x-1/2 lg:-translate-y-1/2',
                    i % 2 ? 'self-end' : 'self-start',
                  )}
                >
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, scale: 0.6 },
                      show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 18, delay: 0.5 + i * 0.12 } },
                    }}
                  >
                    <button
                      ref={(b) => { stopRefs.current[i] = b; }}
                      type="button"
                      data-hit={hit || undefined}
                      aria-haspopup="dialog"
                      aria-label={t('selected.openStep', { n: num(i + 1, lang), title: t(`selected.${s.key}.box`) })}
                      onClick={() => {
                        opener.current = i;
                        setOpen(i);
                      }}
                      className="jm-stop relative flex w-full items-center gap-3 rounded-[22px] bg-surface p-2.5 text-left shadow-soft lg:flex-col lg:items-stretch lg:gap-0 lg:pb-3"
                    >
                      <span aria-hidden className="absolute -left-3 -top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-paper bg-primary font-display text-[15px] font-bold text-surface">
                        {num(i + 1, lang)}
                      </span>
                      <span aria-hidden className="absolute -top-2.5 right-2.5 z-10 flex gap-0.5">
                        {s.ideas.map((c) => (
                          <span
                            key={c}
                            className={cx(
                              'flex h-5 w-5 items-center justify-center rounded-full border-2 border-paper font-display text-[11px] font-bold transition-colors duration-300',
                              idea === c ? 'bg-coral text-surface' : 'bg-primary-soft text-primary',
                            )}
                          >
                            {c.toUpperCase()}
                          </span>
                        ))}
                      </span>
                      <span className="w-[46%] shrink-0 overflow-hidden rounded-[14px] bg-paper lg:w-full">
                        <JourneyArt i={i} />
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5 lg:mt-2">
                        <span className="font-display text-[15px] font-bold leading-snug text-ink">{t(`selected.${s.key}.box`)}</span>
                        <span aria-hidden className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink">
                          {t('selected.open')}
                          <ArrowUpRight size={13} />
                        </span>
                      </span>
                    </button>
                  </motion.div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* The A-F ideas: tap one to light up the stops it powers. */}
        <motion.div
          className="mt-8 flex flex-col items-center gap-3 lg:mt-6"
          variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { delay: 1.3, duration: 0.5 } } }}
        >
          <h3 className={cx('text-xs font-bold text-muted', lang === 'en' && 'uppercase tracking-[0.14em]')}>{t('selected.ideasLabel')}</h3>
          <ul
            data-testid="journey-ideas"
            className="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)] lg:mx-0 lg:w-full lg:flex-wrap lg:justify-center lg:overflow-visible lg:px-0 lg:[mask-image:none]"
          >
            {IDEAS.map((c) => (
              <li key={c} className="shrink-0 snap-start">
                <button
                  type="button"
                  aria-pressed={idea === c}
                  onClick={() => pick(c)}
                  className={cx(
                    'inline-flex min-h-11 items-center gap-2 rounded-full border bg-surface py-1 pl-1.5 pr-3.5 text-sm font-semibold text-ink transition-all duration-200 hover:border-coral hover:shadow-glow',
                    idea === c ? 'border-coral shadow-glow' : 'border-line',
                  )}
                >
                  <span aria-hidden className={cx('flex h-7 w-7 items-center justify-center rounded-full font-display text-[13px] font-bold transition-colors', idea === c ? 'bg-coral text-surface' : 'bg-primary-soft text-primary')}>
                    {c.toUpperCase()}
                  </span>
                  {t(`selected.idea.${c}.title`)}
                </button>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="min-h-[3em] max-w-[56ch] text-center text-sm text-muted">
            {idea
              ? t('selected.ideaShows', { desc: t(`selected.idea.${idea}.body`), steps: steps(idea).join(t('selected.join')) })
              : t('selected.ideasHint')}
          </p>
        </motion.div>
      </motion.div>

      <StepDialog index={open} onIndex={setOpen} onClosed={() => stopRefs.current[opener.current]?.focus()} />
    </Section>
  );
}

/** The popup for step `index`: picture, words, ideas, Back and Next. A centred card from 768 px, a sheet below. */
function StepDialog({ index, onIndex, onClosed }: { index: number | null; onIndex: (i: number | null) => void; onClosed: () => void }) {
  const { t } = useTranslation(['home', 'core']);
  const lang = useUi((s) => s.lang);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const i = index ?? 0;
  const s = JOURNEY[i];
  const last = JOURNEY.length - 1;
  const go = (n: number) => onIndex(Math.max(0, Math.min(last, n)));

  // Phones: swipe down (from the top of the sheet) closes, swipe sideways moves between steps.
  const onPointerDown = (e: PointerEvent) => {
    swipe.current = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (dy > 80 && Math.abs(dy) > Math.abs(dx) && e.currentTarget.scrollTop === 0) onIndex(null);
    else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? i + 1 : i - 1);
  };

  return (
    <RadixDialog.Root open={index !== null} onOpenChange={(o) => !o && onIndex(null)}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="jm-veil fixed inset-0 z-40 grid items-end bg-ink/45 backdrop-blur-sm md:place-items-center md:p-5">
          <RadixDialog.Content
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') go(i + 1);
              if (e.key === 'ArrowLeft') go(i - 1);
            }}
            onCloseAutoFocus={(e) => {
              // Back to the stop that opened it, so a keyboard user keeps their place on the map.
              e.preventDefault();
              onClosed();
            }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            className="jm-dialog relative grid max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-hero bg-paper shadow-lift md:max-h-[calc(100dvh-40px)] md:max-w-[760px] md:grid-cols-2 md:rounded-hero"
          >
            <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line md:hidden" />
            <RadixDialog.Close
              aria-label={t('core:close')}
              className="absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-primary"
            >
              <X aria-hidden size={20} />
            </RadixDialog.Close>
            <div className="grid place-items-center bg-surface px-12 py-4 md:p-7">
              <JourneyArt i={i} className="max-w-[300px]" />
            </div>
            <div className="flex flex-col px-5 pt-5 md:px-8 md:pt-8">
              <p className={cx('text-xs font-bold text-accent-ink', lang === 'en' && 'uppercase tracking-[0.14em]')}>
                {t('selected.stepOf', { n: num(i + 1, lang), total: num(JOURNEY.length, lang) })}
              </p>
              <RadixDialog.Title className="mt-2 font-display text-[26px] font-bold leading-tight text-ink md:text-[30px]">
                {t(`selected.${s.key}.box`)}
              </RadixDialog.Title>
              <p className="mt-2.5 font-semibold text-ink">{t(`selected.${s.key}.lead`)}</p>
              <RadixDialog.Description className="mt-2 text-muted">{t(`selected.${s.key}.body`)}</RadixDialog.Description>
              <ul className="mt-4 flex flex-col gap-2 border-t border-dashed border-line pt-3.5">
                {s.ideas.map((c) => (
                  <li key={c} className="flex items-start gap-2.5 text-sm text-muted">
                    <span aria-hidden className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-coral font-display text-xs font-bold text-surface">
                      {c.toUpperCase()}
                    </span>
                    <span>
                      <strong className="mr-1.5 text-ink">{t(`selected.idea.${c}.title`)}</strong>
                      {t(`selected.idea.${c}.body`)}
                    </span>
                  </li>
                ))}
              </ul>
              <Source n={43} className="mt-3 text-xs" />
              <div className="pb-safe sticky bottom-0 -mx-5 mt-auto flex items-center gap-2 bg-paper px-5 pt-5 md:static md:mx-0 md:px-0 md:pb-7">
                <Button variant="secondary" className="shrink-0 whitespace-nowrap rounded-full px-4" disabled={i === 0} onClick={() => go(i - 1)}>
                  <ArrowLeft aria-hidden size={16} />
                  {t('core:back')}
                </Button>
                <Button className="shrink-0 whitespace-nowrap rounded-full px-4" onClick={() => (i === last ? onIndex(null) : go(i + 1))}>
                  {i === last ? t('core:done') : t('core:next')}
                  {i !== last && <ArrowRight aria-hidden size={16} />}
                </Button>
                <span aria-hidden className="ml-auto flex gap-1">
                  {JOURNEY.map((j, k) => (
                    <span key={j.key} className={cx('h-[7px] rounded-full transition-all duration-300', k === i ? 'w-5 bg-coral' : 'w-[7px] bg-line')} />
                  ))}
                </span>
              </div>
            </div>
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
