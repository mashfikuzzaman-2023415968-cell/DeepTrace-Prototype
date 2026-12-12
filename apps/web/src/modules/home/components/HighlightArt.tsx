// Highlight card art (Quiet Dawn): one original illustration per card, each showing what its card says, drawn from
// the motif language (Sanctuary Layers, Trace Fragments, the Coral Thread, the Constellation). They replace six
// unrelated stock photos. Decorative only (aria-hidden), token colours only, no text inside (nothing to translate).
// Each draws in once when it scrolls into view; reduced motion shows the finished picture at once.
import { motion, type Transition } from 'framer-motion';
import type { ReactNode } from 'react';
import { useMotion } from '@/core/theme/motion';

const EASE: Transition['ease'] = [0.22, 1, 0.36, 1];

/** Colours for a dark or a light card. */
function palette(dark: boolean) {
  return dark
    ? { line: 'var(--periwinkle)', fill: 'var(--primary-hover)', soft: 'var(--periwinkle)', paper: 'var(--surface)', accent: 'var(--coral)', quiet: 'var(--silver)' }
    : { line: 'var(--primary)', fill: 'var(--surface)', soft: 'var(--iris)', paper: 'var(--surface)', accent: 'var(--coral)', quiet: 'var(--iris)' };
}
type Pal = ReturnType<typeof palette>;

/** The SVG frame plus the once-on-view reveal shared by every piece. */
function Frame({ children }: { children: ReactNode }) {
  const m = useMotion();
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 320 240"
      className="h-full max-h-[220px] w-full"
      initial={m.reduced ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
    >
      {children}
    </motion.svg>
  );
}

/** Fades and lifts a group in, `i` steps after the first. */
const step = (i: number) => ({
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.1 + i * 0.15 } },
});
/** Draws a stroke from start to end, `i` steps after the first. */
const draw = (i: number) => ({
  hidden: { pathLength: 0, opacity: 0 },
  show: { pathLength: 1, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: 0.1 + i * 0.15 } },
});

/** 01 Seal now, decide later: the picture stays in the phone, wrapped in layers, fingerprinted and time-stamped. */
function SealArt({ p }: { p: Pal }) {
  return (
    <Frame>
      {[0, 1, 2].map((i) => (
        <motion.rect key={i} variants={step(2 - i)} x={92 - i * 16} y={30 - i * 12} width={96 + i * 32} height={180 + i * 24} rx={22 + i * 6}
          fill="none" stroke={p.soft} strokeOpacity={0.55 - i * 0.15} strokeWidth="1.5" />
      ))}
      <motion.g variants={step(0)}>
        <rect x="104" y="40" width="72" height="160" rx="14" fill={p.fill} stroke={p.line} strokeWidth="2" />
        <rect x="128" y="48" width="24" height="4" rx="2" fill={p.soft} fillOpacity="0.5" />
        {/* the picture, blurred by default: soft shapes only */}
        <rect x="114" y="66" width="52" height="64" rx="8" fill={p.soft} fillOpacity="0.18" />
        <path d="M118 122 L132 104 L142 114 L150 106 L162 122 Z" fill={p.soft} fillOpacity="0.35" />
        <circle cx="152" cy="80" r="5" fill={p.accent} fillOpacity="0.6" />
        <rect x="114" y="140" width="40" height="5" rx="2.5" fill={p.soft} fillOpacity="0.4" />
        <rect x="114" y="151" width="28" height="5" rx="2.5" fill={p.soft} fillOpacity="0.25" />
      </motion.g>
      {/* fingerprint */}
      <motion.g variants={step(3)}>
        <circle cx="236" cy="82" r="28" fill={p.fill} stroke={p.accent} strokeWidth="2" />
        {[6, 11, 16, 21].map((r) => (
          <path key={r} d={`M${236 - r} 86 a${r} ${r} 0 0 1 ${r * 2} 0`} fill="none" stroke={p.accent} strokeWidth="1.8" strokeLinecap="round" strokeDasharray={r > 15 ? '10 4' : undefined} />
        ))}
      </motion.g>
      {/* time record */}
      <motion.g variants={step(4)}>
        <circle cx="236" cy="160" r="24" fill={p.fill} stroke={p.line} strokeWidth="2" />
        <path d="M236 146 V160 L246 166" fill="none" stroke={p.line} strokeWidth="2.2" strokeLinecap="round" />
      </motion.g>
      <motion.path variants={draw(3)} d="M188 100 C200 96 204 90 208 86" fill="none" stroke={p.accent} strokeWidth="1.5" strokeDasharray="4 4" />
      <motion.path variants={draw(4)} d="M188 150 C200 154 206 158 212 160" fill="none" stroke={p.line} strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="4 4" />
    </Frame>
  );
}

/** 02 Signals, not a verdict: translucent planes over a fine grid, a lens and a scan line, and no score. */
function SignalsArt({ p }: { p: Pal }) {
  return (
    <Frame>
      <g stroke={p.soft} strokeOpacity="0.18" strokeWidth="1">
        {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={40 + i * 30} y1="20" x2={40 + i * 30} y2="220" />)}
        {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1="30" y1={30 + i * 30} x2="290" y2={30 + i * 30} />)}
      </g>
      {[0, 1, 2].map((i) => (
        <motion.path key={i} variants={step(i)} d={`M${86 + i * 26} ${70 + i * 8} L${176 + i * 26} ${54 + i * 8} L${176 + i * 26} ${168 + i * 8} L${86 + i * 26} ${184 + i * 8} Z`}
          fill={p.soft} fillOpacity={0.1 + i * 0.06} stroke={p.line} strokeOpacity={0.35 + i * 0.2} strokeWidth="1.5" />
      ))}
      <motion.line variants={draw(3)} x1="70" y1="132" x2="250" y2="132" stroke={p.accent} strokeWidth="2" strokeLinecap="round" />
      <motion.g variants={step(4)}>
        <circle cx="232" cy="74" r="26" fill={p.paper} fillOpacity="0.7" stroke={p.line} strokeWidth="2.5" />
        <path d="M251 93 L270 112" stroke={p.line} strokeWidth="5" strokeLinecap="round" />
        <circle cx="226" cy="70" r="3" fill={p.accent} />
        <circle cx="238" cy="80" r="2" fill={p.soft} />
      </motion.g>
    </Frame>
  );
}

const NODES = [[62, 62], [252, 52], [278, 150], [196, 206], [56, 176]] as const;
const EDGES: { to: number; style: 'seen' | 'match' | 'you' }[] = [
  { to: 0, style: 'seen' }, { to: 1, style: 'match' }, { to: 2, style: 'seen' }, { to: 3, style: 'you' }, { to: 4, style: 'match' },
];

/** 03 Map the spread: one sealed link at the centre, the posts around it, lines drawn in first-seen order. */
function SpreadArt({ p }: { p: Pal }) {
  const C = [160, 124];
  const dash = { seen: undefined, match: '6 5', you: '1.5 5' } as const;
  const colour = { seen: p.line, match: p.accent, you: p.quiet } as const;
  return (
    <Frame>
      {EDGES.map((e, i) => {
        const [x, y] = NODES[e.to];
        return (
          <motion.path key={i} variants={draw(i + 1)} d={`M${C[0]} ${C[1]} Q${(C[0] + x) / 2 + 18} ${(C[1] + y) / 2 - 18} ${x} ${y}`}
            fill="none" stroke={colour[e.style]} strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" strokeDasharray={dash[e.style]} />
        );
      })}
      {NODES.map(([x, y], i) => (
        <motion.g key={i} variants={step(i + 2)}>
          <rect x={x - 22} y={y - 16} width="44" height="32" rx="9" fill={p.fill} stroke={p.soft} strokeOpacity="0.6" strokeWidth="1.5" />
          <rect x={x - 14} y={y - 8} width="12" height="10" rx="2" fill={p.soft} fillOpacity="0.35" />
          <rect x={x + 1} y={y - 7} width="13" height="3" rx="1.5" fill={p.soft} fillOpacity="0.5" />
          <rect x={x + 1} y={y - 1} width="9" height="3" rx="1.5" fill={p.soft} fillOpacity="0.3" />
        </motion.g>
      ))}
      <motion.g variants={step(0)}>
        <circle cx={C[0]} cy={C[1]} r="34" fill={p.accent} fillOpacity="0.12" />
        <circle cx={C[0]} cy={C[1]} r="24" fill={p.fill} stroke={p.accent} strokeWidth="2.5" />
        {/* a link, two chain rings */}
        <rect x={C[0] - 13} y={C[1] - 6} width="16" height="12" rx="6" fill="none" stroke={p.paper} strokeWidth="2.2" />
        <rect x={C[0] - 3} y={C[1] - 6} width="16" height="12" rx="6" fill="none" stroke={p.paper} strokeWidth="2.2" />
      </motion.g>
    </Frame>
  );
}

/** 04 The right legal route: a rules table, a fork, one path to the right office, the mediation path closed. */
function RouteArt({ p }: { p: Pal }) {
  return (
    <Frame>
      <motion.g variants={step(0)}>
        <rect x="26" y="78" width="82" height="88" rx="12" fill={p.fill} stroke={p.line} strokeWidth="2" />
        {[0, 1, 2, 3].map((r) => (
          <g key={r}>
            <rect x="38" y={94 + r * 17} width="20" height="7" rx="3" fill={p.soft} fillOpacity="0.45" />
            <rect x="64" y={94 + r * 17} width="32" height="7" rx="3" fill={r === 1 ? p.accent : p.soft} fillOpacity={r === 1 ? 0.8 : 0.25} />
          </g>
        ))}
      </motion.g>
      {/* the open route */}
      <motion.path variants={draw(1)} d="M108 122 C150 122 160 70 206 70" fill="none" stroke={p.line} strokeWidth="2.5" strokeLinecap="round" />
      <motion.path variants={step(2)} d="M200 63 L210 70 L200 77" fill="none" stroke={p.line} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <motion.g variants={step(3)}>
        <path d="M222 58 L258 40 L294 58 Z" fill={p.fill} stroke={p.line} strokeWidth="2" strokeLinejoin="round" />
        <rect x="222" y="58" width="72" height="6" fill={p.line} />
        {[0, 1, 2, 3].map((c) => <rect key={c} x={230 + c * 16} y="68" width="6" height="30" rx="2" fill={p.soft} fillOpacity="0.55" />)}
        <rect x="218" y="100" width="80" height="7" rx="3" fill={p.line} />
        <circle cx="290" cy="40" r="11" fill="var(--success)" />
        <path d="M285 40 L289 44 L296 36" fill="none" stroke={p.paper} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      {/* the mediation route, closed for image abuse */}
      <motion.path variants={draw(2)} d="M108 130 C150 130 160 180 200 180" fill="none" stroke={p.soft} strokeOpacity="0.5" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" />
      <motion.g variants={step(4)}>
        <circle cx="226" cy="180" r="22" fill={p.fill} stroke={p.soft} strokeOpacity="0.6" strokeWidth="1.5" />
        <path d="M214 186 L222 178 L230 186 M222 178 L226 174 L238 174" fill="none" stroke={p.soft} strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        <path d="M200 166 L252 194" stroke="var(--accent-ink)" strokeWidth="3" strokeLinecap="round" />
      </motion.g>
    </Frame>
  );
}

/** 05 Before it is shared: the threatening message is sealed inside layers, and the accounts are locked. */
function BeforeArt({ p }: { p: Pal }) {
  return (
    <Frame>
      {[0, 1].map((i) => (
        <motion.rect key={i} variants={step(2 - i)} x={44 - i * 14} y={48 - i * 14} width={148 + i * 28} height={112 + i * 28} rx={24 + i * 6}
          fill="none" stroke={p.soft} strokeOpacity={0.5 - i * 0.2} strokeWidth="1.5" />
      ))}
      <motion.g variants={step(0)}>
        <path d="M62 64 H174 a12 12 0 0 1 12 12 V128 a12 12 0 0 1 -12 12 H96 L76 158 V140 H62 a12 12 0 0 1 -12 -12 V76 a12 12 0 0 1 12 -12 Z"
          fill={p.fill} stroke={p.line} strokeWidth="2" strokeLinejoin="round" />
        <rect x="66" y="82" width="86" height="7" rx="3.5" fill={p.soft} fillOpacity="0.5" />
        <rect x="66" y="98" width="104" height="7" rx="3.5" fill={p.soft} fillOpacity="0.35" />
        <rect x="66" y="114" width="60" height="7" rx="3.5" fill={p.accent} fillOpacity="0.7" />
      </motion.g>
      {/* a seal: the time-stamped copy */}
      <motion.g variants={step(3)}>
        <circle cx="186" cy="62" r="14" fill={p.accent} />
        <path d="M180 62 L185 67 L193 57" fill="none" stroke={p.paper} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      {/* accounts, locked */}
      {[0, 1, 2].map((i) => (
        <motion.g key={i} variants={step(4 + i)}>
          <rect x="226" y={52 + i * 54} width="66" height="40" rx="12" fill={p.fill} stroke={p.soft} strokeOpacity="0.6" strokeWidth="1.5" />
          <circle cx="246" cy={72 + i * 54} r="9" fill={p.soft} fillOpacity="0.35" />
          <rect x="266" y={70 + i * 54} width="14" height="12" rx="3" fill={p.line} />
          <path d={`M269 ${70 + i * 54} v-4 a4 4 0 0 1 8 0 v4`} fill="none" stroke={p.line} strokeWidth="2" />
        </motion.g>
      ))}
    </Frame>
  );
}

/** 06 Follow-up that does not drop you: four steps rising in turn, two done, one active, a thread carrying on. */
function FollowupArt({ p }: { p: Pal }) {
  const STEPS = [[50, 186], [120, 146], [190, 106], [260, 66]] as const;
  return (
    <Frame>
      <motion.path variants={draw(0)} d="M30 200 H70 V160 H140 V120 H210 V80 H290" fill="none" stroke={p.soft} strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" />
      <motion.path variants={draw(1)} d="M50 186 C80 186 92 146 120 146 S162 106 190 106" fill="none" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" />
      {STEPS.map(([x, y], i) => (
        <motion.g key={i} variants={step(i + 1)}>
          {i === 2 && <circle cx={x} cy={y} r="22" fill={p.accent} fillOpacity="0.15" />}
          <circle cx={x} cy={y} r="14" fill={i < 2 ? p.line : p.fill} stroke={i === 2 ? p.accent : p.line} strokeWidth={i === 3 ? 1.5 : 2.5} strokeDasharray={i === 3 ? '4 4' : undefined} />
          {i < 2 && <path d={`M${x - 6} ${y} L${x - 1} ${y + 5} L${x + 7} ${y - 5}`} fill="none" stroke={p.paper} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
          {i === 2 && <circle cx={x} cy={y} r="5" fill={p.accent} />}
        </motion.g>
      ))}
    </Frame>
  );
}

const ART: Record<string, (props: { p: Pal }) => ReactNode> = { seal: SealArt, signals: SignalsArt, spread: SpreadArt, route: RouteArt, before: BeforeArt, followup: FollowupArt };

/** The illustration for one highlight card, in its card's dark or light palette; null for a card without one. */
export function HighlightArt({ id, dark }: { id: string; dark: boolean }) {
  const Art = ART[id];
  return Art ? <Art p={palette(dark)} /> : null;
}
