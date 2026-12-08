// Section 6, watch the spread (proposal 6.8): a hand-drawn fictional map, not xyflow. One origin post, two observed
// forwards (solid), two matching copies (dashed), one survivor-reported link (dotted). Line style carries the
// meaning as well as colour (spec 6.1). Edges draw in first-seen order with `edgeDraw`.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/core/ui';
import { useMotion } from '@/core/theme/motion';
import { Section } from './Section';

type Kind = 'forward' | 'copy' | 'reported';
const DASH: Record<Kind, string | undefined> = { forward: undefined, copy: '8 6', reported: '2 6' };
const STROKE: Record<Kind, string> = { forward: 'var(--primary)', copy: 'var(--accent-ink)', reported: 'var(--ink)' };

// Fictional positions in a 360 x 240 box; the first node is the earliest-seen post.
const NODES = [
  { id: 'o', x: 60, y: 120, r: 16 },
  { id: 'f1', x: 180, y: 50, r: 11 }, { id: 'f2', x: 180, y: 190, r: 11 },
  { id: 'c1', x: 300, y: 30, r: 9 }, { id: 'c2', x: 300, y: 130, r: 9 }, { id: 'r1', x: 300, y: 215, r: 9 },
] as const;
// Edges in first-seen order.
const EDGES: { from: string; to: string; kind: Kind }[] = [
  { from: 'o', to: 'f1', kind: 'forward' }, { from: 'o', to: 'f2', kind: 'forward' },
  { from: 'f1', to: 'c1', kind: 'copy' }, { from: 'f1', to: 'c2', kind: 'copy' }, { from: 'f2', to: 'r1', kind: 'reported' },
];
const at = (id: string) => NODES.find((n) => n.id === id)!;

/** The fictional spread map with its legend and honest limits. */
export function SpreadMiniMap() {
  const { t } = useTranslation('home');
  const m = useMotion();
  return (
    <Section id="spread" title={t('spread.title')}>
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-center">
        <figure className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-soft">
          <StatusBadge tone="info" className="self-start">{t('spread.badge')}</StatusBadge>
          <motion.svg
            role="img"
            aria-label={t('spread.mapLabel')}
            viewBox="0 0 360 240"
            className="h-auto w-full"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
          >
            {EDGES.map((e, i) => {
              const a = at(e.from);
              const b = at(e.to);
              return (
                <motion.path
                  key={`${e.from}-${e.to}`}
                  d={`M${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`}
                  fill="none"
                  stroke={STROKE[e.kind]}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeDasharray={DASH[e.kind]}
                  variants={DASH[e.kind] ? undefined : m.edgeDraw}
                  custom={i}
                />
              );
            })}
            {NODES.map((n, i) => (
              <circle key={n.id} cx={n.x} cy={n.y} r={n.r} fill={i === 0 ? 'var(--primary)' : 'var(--surface)'} stroke="var(--primary)" strokeWidth={2.5} />
            ))}
            <text x={60} y={160} textAnchor="middle" className="fill-ink font-ui text-[12px] font-semibold">
              {t('spread.earliest')}
            </text>
          </motion.svg>
          <figcaption>
            <p className="pb-2 text-sm font-semibold text-ink">{t('spread.legend')}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {(Object.keys(DASH) as Kind[]).map((k) => (
                <li key={k} data-edge={k} className="flex items-center gap-2 text-sm text-ink">
                  <svg aria-hidden="true" width="32" height="8">
                    <line x1="2" y1="4" x2="30" y2="4" stroke={STROKE[k]} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={DASH[k]} />
                  </svg>
                  {t(`spread.edge.${k}`)}
                </li>
              ))}
            </ul>
          </figcaption>
        </figure>
        <div className="flex flex-col gap-4">
          <p className="text-lg text-ink">{t('spread.body')}</p>
          <p className="text-base text-muted">{t('spread.never')}</p>
          <p className="rounded-card bg-primary-soft p-4 text-base font-semibold text-primary">{t('spread.limit')}</p>
        </div>
      </div>
    </Section>
  );
}
