// The floating Law-Mate companion (Guided Clarity spec 12 to 16): the Guardian Orb launcher and the chat panel.
// - Docking: bottom right by default; it slides (1 s) to the bottom left only when the corner it is in would cover a
//   phone link, a submit button, a switch, a form field or anything marked `data-orb-avoid`; if both corners would,
//   it steps aside (hidden) until the way is clear. It never wanders on its own.
// - Inside the app (after the PIN only, mounted by the app shell): no logo marks on the orb, and it sits above the
//   sticky bottom action bar instead of over it.
// - Motion: it appears (from a coral fragment) on first show, floats at most 3 px only after a
//   few idle seconds, and stops for scrolling, typing, any input, an open menu, the open panel, the person's "Keep
//   Law-Mate still" and reduced motion. Never auto-opens, never makes a sound, shows no message preview.
// - Panel: a side panel on tablets and laptops (non-modal: focus is not trapped, Esc closes), a bottom sheet on
//   phones (modal, can go full screen, follows the on-screen keyboard). Closing returns focus to the launcher.
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Maximize2, Minimize2, Minus, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { quickExit } from '@/core/shells/QuickExit';
import { cx } from '@/core/ui';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';
import { GuardianOrb, type OrbState } from './GuardianOrb';
import { LawMateChat } from './LawMate';
import { useLawMate } from './LawMateContext';

const MARGIN = 16;
const IDLE_MS = 3500;
/** Controls the launcher must never cover (spec 12): calls, submissions, consent switches, form fields, marked areas.
 *  In the app the sidebar navigation too (the public pages' navigation sits at the top, never under a corner). */
const AVOID = 'a[href^="tel:"], button[type="submit"], [role="switch"], input, textarea, select, [data-orb-avoid]';
const AVOID_APP = `${AVOID}, nav`;

/** Height of a sticky or fixed bar along the bottom edge (the app's action bar), so the launcher sits above it. */
function bottomBar(dock: HTMLElement | null): number {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  let lift = 0;
  for (const x of [vw * 0.1, vw / 2, vw * 0.9]) {
    for (const el of document.elementsFromPoint(x, vh - 2)) {
      if (dock?.contains(el)) continue;
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        const pos = getComputedStyle(n).position;
        if (pos !== 'sticky' && pos !== 'fixed') continue;
        const r = n.getBoundingClientRect();
        if (r.bottom >= vh - 2 && r.top > vh / 2) lift = Math.max(lift, vh - r.top);
        break;
      }
    }
  }
  return Math.round(lift);
}

/** Width breakpoint of the panel: a side panel from 768 px, a bottom sheet below. */
function useWide(): boolean {
  const q = '(min-width: 768px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return;
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

/** The header avatar and the launcher share one orb (a framer layoutId), so it travels into the panel and back. */
function Orb({ size, state, hover, glow, emerge, shared, plain }: { size: number; state: OrbState; hover?: boolean; glow: number; emerge?: boolean; shared: boolean; plain?: boolean }) {
  return (
    <motion.span layoutId={shared ? 'lawmate-orb' : undefined} transition={{ duration: 0.35, ease: EASE_DAWN }} className="inline-grid place-items-center">
      <GuardianOrb size={size} state={state} hover={hover} glow={glow} emerge={emerge} plain={plain} />
    </motion.span>
  );
}

/** An icon-only header button with its spoken name (and a tooltip for mouse users). */
function HeadButton({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: ReactNode; pressed?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-full text-surface/90 transition-colors hover:bg-surface/15 hover:text-surface">
      {children}
    </button>
  );
}

/** The companion: launcher plus panel, inside LawMateProvider. Once per public page (home and help), and once in the
 *  app shell after the PIN (`inApp`). */
export function LawMateDock({ inApp = false }: { inApp?: boolean }) {
  const { t } = useTranslation('home');
  const m = useMotion();
  const mate = useLawMate();
  const wide = useWide();
  const size = wide ? 64 : 54;
  const [side, setSide] = useState<'right' | 'left'>('right');
  const sideRef = useRef<'right' | 'left'>('right');
  const [vw, setVw] = useState(() => (typeof document !== 'undefined' ? document.documentElement.clientWidth : 0));
  const [blocked, setBlocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [idle, setIdle] = useState(false);
  const [hover, setHover] = useState(false);
  const [full, setFull] = useState(false);
  const [seen, setSeen] = useState(false);
  const [kb, setKb] = useState({ height: 0, bottom: 0 });
  const [lift, setLift] = useState(0);
  const launcher = useRef<HTMLButtonElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const wasOpen = useRef(false);

  // On every section of the public pages it is mounted on; it never opens by itself.
  const visible = !mate.open && !blocked && !menuOpen && !(typing && !wide);
  const state: OrbState = mate.busy ? 'thinking' : mate.turns.at(-1)?.reply?.why === 'error' ? 'error' : 'rest';

  // Where the launcher may sit: test both bottom corners against the controls it must never cover.
  const place = useCallback(() => {
    if (typeof document.elementsFromPoint !== 'function') return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const pad = 8;
    const up = bottomBar(dock.current);
    const free = (s: 'right' | 'left') => {
      const x0 = s === 'right' ? vw - MARGIN - size - pad : MARGIN - pad;
      const y0 = vh - MARGIN - up - size - pad;
      const span = size + 2 * pad;
      for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
        const hits = document.elementsFromPoint(x0 + fx * span, y0 + fy * span);
        if (hits.some((el) => !dock.current?.contains(el) && el.closest(inApp ? AVOID_APP : AVOID))) return false;
      }
      return true;
    };
    const cur = sideRef.current;
    const other = cur === 'right' ? 'left' : 'right';
    const next = free(cur) ? cur : free(other) ? other : null;
    if (next) { sideRef.current = next; setSide(next); }
    setBlocked(next === null);
    setLift(up);
    setVw(vw);
  }, [size, inApp]);

  // Re-check (once per frame) on scroll and resize, and whenever the page changes: a menu or dialog opens (Radix
  // portals into <body>), or the app moves to another screen with its own action bar.
  useEffect(() => {
    let raf = 0;
    const check = () => {
      setMenuOpen(!!document.querySelector('[role="dialog"][data-state="open"]:not([data-lawmate])'));
      place();
    };
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(check); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const mo = new MutationObserver((records) => {
      if (records.some((r) => !dock.current?.contains(r.target))) schedule(); // not for the launcher's own changes
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: false });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); mo.disconnect(); };
  }, [place]);

  // Typing anywhere else on the page: on phones the keyboard is up, so the launcher steps aside; it never floats then.
  useEffect(() => {
    const on = () => {
      const a = document.activeElement;
      setTyping(!!a && a.matches('input, textarea, select, [contenteditable="true"]') && !a.closest('[data-lawmate]'));
    };
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', on);
    return () => { document.removeEventListener('focusin', on); document.removeEventListener('focusout', on); };
  }, []);

  // Idle float: only after a few seconds with no scroll, pointer or key, so it is still while the person reads.
  useEffect(() => {
    const reset = window.setTimeout(() => setIdle(false), 0);
    if (m.reduced || mate.still || !visible) return () => window.clearTimeout(reset);
    let timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    const wake = () => { setIdle(false); window.clearTimeout(timer); timer = window.setTimeout(() => setIdle(true), IDLE_MS); };
    const evs = ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => { window.clearTimeout(reset); window.clearTimeout(timer); evs.forEach((e) => window.removeEventListener(e, wake)); };
  }, [m.reduced, mate.still, visible]);

  // On phones, follow the on-screen keyboard so it never covers the composer.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || wide || !mate.open) return;
    const on = () => setKb({ height: vv.height, bottom: Math.max(0, window.innerHeight - vv.height - vv.offsetTop) });
    on();
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); };
  }, [wide, mate.open]);

  // Focus: into the panel on open (the composer on a laptop, the heading on a phone, so no keyboard pops up), back to
  // the launcher on close.
  useEffect(() => {
    if (mate.open) {
      wasOpen.current = true;
      if (!wide) window.setTimeout(() => panelHeading.current?.focus(), 50);
    } else if (wasOpen.current) {
      wasOpen.current = false;
      window.setTimeout(() => launcher.current?.focus({ preventScroll: true }), 60);
      setFull(false);
    }
  }, [mate.open, wide]);

  const endChat = () => { mate.clear(); mate.setText(''); mate.setAi(false); mate.closePanel(); };
  const shared = !m.reduced;
  const slide = { duration: m.reduced ? 0 : 1, ease: EASE_DAWN };

  const header = (
    <div className="relative overflow-hidden bg-blue-hour px-3 pb-3 pt-3 text-surface">
      <svg aria-hidden="true" className="pointer-events-none absolute -bottom-10 right-0 h-24 w-56 opacity-30" viewBox="0 0 220 110">
        <path d="M0 80 C 60 20, 120 120, 220 40" fill="none" style={{ stroke: 'var(--coral-light)' }} strokeWidth="1.5" />
        <path d="M0 96 C 70 40, 130 120, 220 64" fill="none" style={{ stroke: 'var(--periwinkle)' }} strokeWidth="1" />
      </svg>
      <div className="relative flex items-center gap-2">
        <Orb size={44} state={state} glow={mate.glow} shared={shared} plain={inApp} />
        <h2 ref={panelHeading} tabIndex={-1} id="lawmate-title" className="min-w-0 flex-1 font-display text-lg font-bold outline-none">{t('law.mate.bot')}</h2>
        {/* QuickExit inside the panel too: on a phone the modal sheet covers the site's Exit button. */}
        <button type="button" onClick={quickExit} className="inline-flex min-h-11 shrink-0 items-center rounded-input bg-ink px-3 text-sm font-semibold text-surface ring-1 ring-surface/30 hover:bg-ink/90" data-testid="lawmate-exit">
          {t('exit', { ns: 'core' })}
        </button>
        {!wide && (
          <HeadButton label={t(full ? 'law.gc.mate.small' : 'law.gc.mate.full')} onClick={() => setFull((f) => !f)}>
            {full ? <Minimize2 aria-hidden size={18} /> : <Maximize2 aria-hidden size={18} />}
          </HeadButton>
        )}
        <HeadButton label={t('law.gc.mate.minimise')} onClick={mate.closePanel}><Minus aria-hidden size={20} /></HeadButton>
        <HeadButton label={t('law.gc.mate.close')} onClick={endChat}><X aria-hidden size={20} /></HeadButton>
      </div>
      <div className="relative mt-2 flex flex-wrap items-center justify-between gap-2">
        <p id="lawmate-desc" className="text-sm text-periwinkle">{t('law.gc.mate.tag')}</p>
        <span className="flex flex-wrap items-center gap-2">
        {mate.offered && <AiSwitch />}
        <button type="button" aria-pressed={mate.still} onClick={() => mate.setStill(!mate.still)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-surface/30 px-3 text-xs font-semibold text-surface hover:bg-surface/10">
          {mate.still ? <Play aria-hidden size={13} /> : <Pause aria-hidden size={13} />}
          {t('law.gc.mate.still')}
        </button>
        {mate.turns.length > 0 && (
          <button type="button" onClick={mate.clear} disabled={mate.busy} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-surface/30 px-3 text-xs font-semibold text-surface hover:bg-surface/10 disabled:opacity-60">
            <RotateCcw aria-hidden size={13} />
            {t('law.gc.mate.clear')}
          </button>
        )}
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Launcher. Fixed above the bottom safe area; slides between corners; steps aside when it would cover a control. */}
      <div ref={dock} data-lawmate="" className="pointer-events-none fixed inset-x-0 z-30" style={{ bottom: lift ? MARGIN + lift : `calc(${MARGIN}px + env(safe-area-inset-bottom))` }}>
        <AnimatePresence>
          {visible && (
            <motion.div
              key="launcher"
              className="pointer-events-auto absolute bottom-0"
              style={{ right: MARGIN }}
              initial={{ opacity: 0, x: side === 'left' ? -(vw - size - 2 * MARGIN) : 0 }}
              animate={{ opacity: 1, x: side === 'left' ? -(vw - size - 2 * MARGIN) : 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              onAnimationComplete={() => setSeen(true)}
              transition={{ x: slide, opacity: { duration: 0.25 } }}
            >
              <motion.button
                ref={launcher}
                type="button"
                aria-label={t('law.gc.mate.open')}
                aria-expanded={mate.open}
                aria-controls="lawmate-panel"
                onClick={mate.openPanel}
                onPointerEnter={() => setHover(true)}
                onPointerLeave={() => setHover(false)}
                onFocus={() => setHover(true)}
                onBlur={() => setHover(false)}
                animate={idle ? { y: [0, -3, 0] } : { y: 0 }}
                whileHover={m.reduced ? undefined : { scale: 1.05 }}
                whileTap={m.reduced ? undefined : { scale: 0.96 }}
                transition={idle ? { y: { duration: 4, ease: 'easeInOut', repeat: Infinity } } : { duration: 0.3 }}
                className="grid place-items-center rounded-full shadow-lift focus-visible:outline-offset-4"
                style={{ width: size, height: size }}
                data-testid="lawmate-launcher"
              >
                <Orb size={size} state={state} hover={hover} glow={mate.glow} emerge={!seen} shared={shared} plain={inApp} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Panel: a non-modal side panel from 768 px. */}
      {wide && (
        <AnimatePresence>
          {mate.open && (
            <motion.aside
              key="panel"
              id="lawmate-panel"
              data-lawmate=""
              role="dialog"
              aria-modal="false"
              aria-labelledby="lawmate-title"
              aria-describedby="lawmate-desc"
              onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); mate.closePanel(); } }}
              initial={{ opacity: 0, x: m.reduced ? 0 : 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: m.reduced ? 0 : 32, transition: { duration: m.reduced ? 0 : 0.25 } }}
              transition={{ duration: m.reduced ? 0 : 0.32, ease: EASE_DAWN }}
              className="fixed bottom-4 right-4 z-40 flex max-h-[min(720px,calc(100dvh-7.5rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-lift lg:w-[400px]"
              style={{ height: 'min(720px, calc(100dvh - 7.5rem))' }}
            >
              {header}
              <LawMateChat autoFocus />
            </motion.aside>
          )}
        </AnimatePresence>
      )}

      {/* Panel: a modal bottom sheet below 768 px (focus kept inside; Esc and the overlay close it). */}
      {!wide && (
        <Dialog.Root open={mate.open} onOpenChange={(o) => (o ? mate.openPanel() : mate.closePanel())}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
            <Dialog.Content
              id="lawmate-panel"
              data-lawmate=""
              aria-labelledby="lawmate-title"
              aria-describedby="lawmate-desc"
              onOpenAutoFocus={(e) => e.preventDefault()}
              className={cx('fixed inset-x-0 z-50 flex flex-col overflow-hidden bg-surface shadow-lift', full ? 'rounded-none' : 'rounded-t-hero')}
              style={{
                bottom: kb.bottom,
                height: kb.height ? (full ? kb.height : Math.min(kb.height, Math.round(kb.height * 0.88))) : full ? '100dvh' : '88dvh',
              }}
            >
              <Dialog.Title className="sr-only">{t('law.mate.bot')}</Dialog.Title>
              {!full && <span aria-hidden className="absolute left-1/2 top-1.5 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-surface/50" />}
              {header}
              <LawMateChat />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </>
  );
}

/**
 * The AI-answer switch in the panel header: off unless the person turns it on (no pre-ticked consent). What it does is
 * one tap away behind the "i" button, and the switch is always described by that text for screen readers.
 */
function AiSwitch() {
  const { t } = useTranslation('home');
  const mate = useLawMate();
  const [info, setInfo] = useState(false);
  const id = useId();
  const hint = t(mate.inApp ? 'law.gc.app.aiHint' : 'law.mate.aiHint');
  return (
    <>
    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-surface/30 py-1 pl-3 pr-1 text-xs font-semibold text-surface">
      <label htmlFor={`${id}-sw`}>{t('law.gc.mate.aiShort')}</label>
      <Switch.Root
        id={`${id}-sw`}
        checked={mate.ai}
        onCheckedChange={mate.setAi}
        aria-describedby={`${id}-hint`}
        className="relative h-6 w-10 shrink-0 rounded-full bg-surface/25 transition-colors data-[state=checked]:bg-coral"
      >
        <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-surface shadow-soft transition-transform data-[state=checked]:translate-x-[18px]" />
      </Switch.Root>
      <button
        type="button"
        aria-expanded={info}
        aria-controls={`${id}-hint`}
        aria-label={t('law.gc.mate.aiInfo')}
        onClick={() => setInfo((v) => !v)}
        onKeyDown={(e) => { if (e.key === 'Escape' && info) { e.stopPropagation(); setInfo(false); } }}
        className="grid size-7 place-items-center rounded-full hover:bg-surface/10"
      >
        <Info aria-hidden size={15} />
      </button>
    </span>
    {/* Inside the header, not floating: the header clips anything that sticks out of it. */}
    <span
        id={`${id}-hint`}
        role="note"
        className={cx(info ? 'order-last basis-full rounded-input bg-surface p-3 text-sm leading-snug text-ink' : 'sr-only')}
      >
        {hint}
      </span>
    </>
  );
}
