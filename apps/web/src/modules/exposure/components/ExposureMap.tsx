// The Exposure Map: the server's case graph (GET /cases/{id}/graph) drawn with @xyflow/react. One column per source
// container (channel, page, website), its occurrences under it; the case fingerprint on top. Edges differ by line style
// AND words (legend + detail sheet), never colour alone. Membership is not a forwarding claim; only the platform's own
// "forwarded from" draws an observed forward. "Earliest observed" is never the first upload.
import {
  BaseEdge, getBezierPath, Handle, MarkerType, Position, ReactFlow,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Maximize2, Minimize2, Star } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, ChoiceChips, cx, Sheet, Skeleton, Toggle } from '@/core/ui';
import type { Client, Graph, GraphEdge, GraphNode } from '../lib/api';

/** Line style of each edge type (on the night canvas, each at least 3:1). */
const EDGE: Record<string, { stroke: string; dash?: string; width: number }> = {
  exact_match: { stroke: 'var(--periwinkle)', width: 2.5 },
  phash_match: { stroke: 'var(--coral)', dash: '7 5', width: 2.5 },
  embedding_candidate: { stroke: 'var(--coral-light)', dash: '10 4 2 4', width: 2.5 },
  observed_forward: { stroke: 'var(--peach)', width: 3 },
  survivor_reported: { stroke: 'var(--silver)', dash: '2 5', width: 2.5 },
  source_membership: { stroke: 'var(--iris)', width: 1.25 },
};
const LEGEND = ['exact_match', 'phash_match', 'embedding_candidate', 'observed_forward', 'survivor_reported', 'source_membership'];
const METHODS = ['sha256', 'phash', 'embedding', 'survivor_reported'];

type Data = { n: GraphNode };
type MapNode = Node<Data, 'card'>;
type MapEdge = Edge<{ e: GraphEdge }, 'line'>;
const COL = 196;
const W = 176;

/** One node: the case fingerprint, a source container, or an occurrence. */
function Card({ data: { n } }: NodeProps<MapNode>) {
  const { t } = useTranslation('exposure');
  const occ = n.type === 'occurrence';
  const pending = occ && n.review_status !== 'ACCEPTED';
  return (
    <div
      data-testid={occ ? 'exp-node' : 'exp-container'}
      style={{ width: W }}
      className={cx(
        'relative flex cursor-pointer flex-col gap-0.5 rounded-2xl border px-2.5 pb-2 pt-3 text-left shadow-glow',
        n.type === 'case_reference' ? 'border-coral bg-peach' : occ ? 'bg-surface' : 'border-periwinkle/40 bg-porcelain',
        pending ? 'border-dashed border-edge' : occ && 'border-periwinkle/40',
      )}
    >
      <Handle type="target" position={Position.Top} isConnectable={false} className="!border-0 !bg-transparent" />
      {n.earliest_observed && (
        <span className="absolute -top-3 left-2 inline-flex items-center gap-1 rounded-full border border-coral bg-surface px-2 py-0.5 text-xs font-semibold text-accent-ink">
          <Star aria-hidden size={11} />{n.earliest_tie ? t('map.earliestTie') : t('map.earliest')}
        </span>
      )}
      <span className="text-xs text-muted">{n.type === 'case_reference' ? t('map.refKind') : t(`platform.${n.platform}`, { defaultValue: n.platform })}</span>
      <span className="break-words text-sm font-semibold leading-tight text-ink">{n.type === 'case_reference' ? t('map.ref') : n.title ?? n.label}</span>
      {occ && <span className="text-xs text-muted">{pending ? t(`reviewStatus.${n.review_status}`) : t(`avail.${n.availability_status}`)}</span>}
      {n.simulated && <span className="text-xs font-semibold text-accent-ink">{t('map.simulated')}</span>}
      <Handle type="source" position={Position.Bottom} isConnectable={false} className="!border-0 !bg-transparent" />
    </div>
  );
}

/** One edge, styled by its type; pending candidate edges are fainter. */
function Line({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd }: EdgeProps<MapEdge>) {
  const [path] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  const e = data!.e;
  const s = EDGE[e.type] ?? EDGE.source_membership;
  return (
    <g data-testid="exp-edge" data-type={e.type}>
      <BaseEdge id={id} path={path} markerEnd={markerEnd}
        style={{ stroke: s.stroke, strokeWidth: s.width, strokeDasharray: s.dash, opacity: (e as { pending?: boolean }).pending ? 0.55 : 1 }} />
    </g>
  );
}
const NODE_TYPES = { card: Card };
const EDGE_TYPES = { line: Line };

/** Places the graph: fingerprint on top, one column per container, its occurrences stacked below it. */
function layout(g: Graph): MapNode[] {
  const containers = g.nodes.filter((n) => n.type !== 'occurrence' && n.type !== 'case_reference');
  const ref = g.nodes.find((n) => n.type === 'case_reference');
  const out: MapNode[] = [];
  const width = Math.max(1, containers.length) * COL;
  if (ref) out.push({ id: ref.id, type: 'card', position: { x: width / 2 - W / 2, y: 0 }, data: { n: ref }, draggable: false });
  containers.forEach((c, i) => {
    out.push({ id: c.id, type: 'card', position: { x: i * COL, y: 150 }, data: { n: c }, draggable: false });
    g.nodes.filter((n) => n.type === 'occurrence' && (n as { container?: string }).container === c.id)
      .forEach((o, j) => out.push({ id: o.id, type: 'card', position: { x: i * COL, y: 280 + j * 130 }, data: { n: o }, draggable: false }));
  });
  return out;
}

/** The map tab: filters, the canvas (full screen on demand), the legend and a detail sheet. */
export function ExposureMap({ c, version }: { c: Client; version: number }) {
  const { t } = useTranslation('exposure');
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [pending, setPending] = useState(true);
  const [methods, setMethods] = useState<string[]>([]);
  const [g, setG] = useState<Graph | null>(null);
  const [full, setFull] = useState(false);
  const [open, setOpen] = useState<GraphNode | null>(null);
  // React Flow fits the view once, on mount; mount it only after the frame has a size (else it fits into 0 px).
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [g]);

  useEffect(() => {
    const q = `?include_pending=${pending}${methods.length ? `&method=${methods.join(',')}` : ''}`;
    c.graph(q).then((r) => r.ok && setG(r.data));
  }, [c, pending, methods, version]);

  const nodes = useMemo(() => (g ? layout(g) : []), [g]);
  const edges: MapEdge[] = useMemo(() => (g?.edges ?? []).map((e) => ({
    id: e.id, source: e.source, target: e.target, type: 'line' as const, data: { e },
    ...(e.type === 'observed_forward' ? { markerEnd: { type: MarkerType.ArrowClosed, color: EDGE.observed_forward.stroke, width: 16, height: 16 } } : {}),
  })), [g]);
  const linked = open && g ? g.edges.filter((e) => e.target === open.id || e.source === open.id) : [];
  const nameOf = (id: string) => { const n = g?.nodes.find((x) => x.id === id); return n?.type === 'case_reference' ? t('map.ref') : n?.title ?? n?.label ?? id; };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
        <Toggle checked={pending} onCheckedChange={setPending} label={t('map.showPending')} />
        <ChoiceChips<string> multiple label={t('map.methods')} value={methods} onChange={setMethods}
          options={METHODS.map((m) => ({ value: m, label: t(`method.${m}`) }))} />
      </div>
      {!g ? <Skeleton className="h-96 w-full" /> : (
        <div className={cx(full ? 'fixed inset-0 z-50 flex flex-col bg-night p-2' : 'relative')}>
          <div className="mb-2 flex justify-end">
            <Button variant={full ? 'secondary' : 'ghost'} onClick={() => setFull(!full)} aria-pressed={full}>
              {full ? <Minimize2 aria-hidden size={18} /> : <Maximize2 aria-hidden size={18} />}{full ? t('map.exitFull') : t('map.full')}
            </Button>
          </div>
          <div ref={frame} role="region" aria-label={t('map.region')} data-testid="exposure-map"
            className={cx('relative w-full overflow-hidden rounded-card border border-night bg-night bg-midnight', full ? 'flex-1' : 'h-[32rem]')}>
            {width > 0 && <ReactFlow key={`${nodes.length}-${full}-${lang}-${width}`} nodes={nodes} edges={edges} nodeTypes={NODE_TYPES} edgeTypes={EDGE_TYPES}
              fitView fitViewOptions={{ padding: 0.08, maxZoom: 1 }} minZoom={0.25} maxZoom={2.5}
              nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} zoomOnScroll={false} preventScrolling={false}
              onNodeClick={(_, n) => setOpen(n.data.n)} />}
          </div>
        </div>
      )}
      <p className="text-sm text-muted">{g?.earliest_rule ? t('map.earliestRule') : null}</p>

      <section aria-labelledby="exp-legend" className="rounded-card border border-line bg-surface p-4">
        <h2 id="exp-legend" className="mb-3 text-base font-semibold text-ink">{t('map.legend')}</h2>
        <ul className="flex flex-col gap-3">
          {LEGEND.map((l) => (
            <li key={l} className="flex items-start gap-3">
              <svg aria-hidden="true" width="52" height="20" className="mt-0.5 shrink-0 rounded-md bg-night">
                <line x1="6" y1="10" x2="46" y2="10" stroke={EDGE[l].stroke} strokeWidth={EDGE[l].width + 0.5} strokeDasharray={EDGE[l].dash} strokeLinecap="round" />
              </svg>
              <span className="flex flex-col">
                <span className="font-medium text-ink">{t(`edge.${l}`)}</span>
                <span className="text-sm text-muted">{t(`edgeHelp.${l}`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open ? (open.type === 'case_reference' ? t('map.ref') : open.title ?? open.label ?? '') : ''}
        footer={open?.type === 'occurrence' ? <Button block onClick={() => navigate(`/app/exposure/occurrence/${open.id}`)}>{t('map.openDetail')}</Button> : undefined}>
        <ul className="flex flex-col gap-3">
          {linked.map((e) => (
            <li key={e.id} className="flex flex-col">
              <span className="font-semibold text-ink">{t(`edge.${e.type}`, { defaultValue: e.type })}</span>
              <span className="text-sm text-muted">{t('map.between', { a: nameOf(e.source), b: nameOf(e.target) })}</span>
              <span className="text-sm text-ink">{e.basis}</span>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
