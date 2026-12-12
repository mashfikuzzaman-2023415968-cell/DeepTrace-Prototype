// The distribution map (FR-5.6, spec 8.2): @xyflow/react, loaded lazily with this file only. Posts and pages are the
// nodes; edges carry their evidence label in line style, colour and words. The layout is ours (rows by first seen,
// lib/graph.ts `layers`), sized from the measured width so a phone shows the beat-3 map at full scale, no zooming.
// Quiet Dawn "Constellation": an Observatory canvas (Midnight gradient, fine grid); the posts stay light cards so
// their words read well; edges appear once, in first-seen order. It never tracks anything live or names an uploader.
import {
  BaseEdge, EdgeLabelRenderer, getBezierPath, Handle, MarkerType, Position, ReactFlow,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DistEdge, DistNode, EdgeLabel } from '@/core/contracts';
import { useMotion } from '@/core/theme/motion';
import { EDGE_STYLE, layers, nodeParts } from '../lib/graph';

type CardData = { node: DistNode; earliest: boolean; width: number };
type LineData = { label: EdgeLabel; width: number; order: number };
type CardNode = Node<CardData, 'card'>;
type LineEdge = Edge<LineData, 'line'>;

const GAP = 12; // between cards in a row
const ROW = 164; // between rows: room for the card, an edge label of two lines and the ribbon above the next one
const SIDE = 12; // inner margin of the map frame

/** One post or page on the map. The handles are invisible: nothing can be connected by hand. */
function Card({ data }: NodeProps<CardNode>) {
  const { t } = useTranslation('spread');
  const p = nodeParts(data.node);
  return (
    <div
      data-testid="map-node"
      data-label={data.node.label}
      style={{ width: data.width }}
      className="relative flex cursor-pointer flex-col gap-0.5 rounded-2xl border border-periwinkle/40 bg-surface px-2.5 pb-2 pt-3 text-left shadow-glow transition-transform duration-200 hover:-translate-y-0.5"
    >
      <Handle type="target" position={Position.Top} isConnectable={false} className="!border-0 !bg-transparent" />
      {data.earliest && (
        <span className="absolute -top-3 left-2 rounded-full border border-coral bg-surface px-2 py-0.5 font-ui text-xs font-semibold text-accent-ink">{t('map.earliest')}</span>
      )}
      <span className="font-ui text-sm text-muted">{t(`platform.${p.platform}`)}</span>
      <span className="break-all font-ui text-base font-semibold leading-tight text-ink">{p.main}</span>
      <span className="break-all font-ui text-sm leading-tight text-muted">{p.sub || t('map.page')}</span>
      <Handle type="source" position={Position.Bottom} isConnectable={false} className="!border-0 !bg-transparent" />
    </div>
  );
}

/**
 * One edge: its line style and colour, and its words in a small label just above the arrow it points to. Labels sit by
 * their target, not at the middle, so the edges that fan out of one node never stack their words on each other; a label
 * wraps within its card's width.
 */
function Line({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd }: EdgeProps<LineEdge>) {
  const { t } = useTranslation('spread');
  const [path] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  const label = data!.label;
  const s = EDGE_STYLE[label];
  const { reduced } = useMotion();
  return (
    <motion.g
      data-testid="map-edge"
      data-label={label}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.15 + data!.order * 0.18 }}
    >
      <BaseEdge id={id} path={path} markerEnd={markerEnd} style={{ stroke: s.stroke, strokeWidth: 2.5, strokeDasharray: s.dash }} />
      <EdgeLabelRenderer>
        <span
          style={{ transform: `translate(-50%, -100%) translate(${targetX}px, ${targetY - 16}px)`, borderColor: s.stroke, maxWidth: data!.width }}
          className="pointer-events-none absolute rounded-input border bg-paper px-2 py-0.5 text-center font-ui text-xs font-semibold leading-tight text-ink"
        >
          {label === 'matching_copy' ? t('map.likely') : label === 'edited_copy' ? t('map.edited') : t(`map.edge.${label}`)}
        </span>
      </EdgeLabelRenderer>
    </motion.g>
  );
}

// Outside the component, so React Flow gets the same objects on every render.
const NODE_TYPES = { card: Card };
const EDGE_TYPES = { line: Line };

/** Props: the case's map, which node is the earliest seen, and what happens when a node is tapped. */
export interface MapViewProps {
  nodes: DistNode[];
  edges: DistEdge[];
  earliestId?: string;
  onOpen: (id: string) => void;
}

/** The map in a frame as wide as its column; tap a node for its details, pinch to zoom. */
export default function MapView({ nodes, edges, earliestId, onOpen }: MapViewProps) {
  const { t } = useTranslation('spread');
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rows = useMemo(() => layers(nodes, edges), [nodes, edges]);
  const widest = Math.max(1, ...rows.map((r) => r.length));
  // Card width from the room there is, so a full row fits at scale 1; never below 96 px or above 184 px.
  const card = Math.max(96, Math.min(184, Math.floor((width - 2 * SIDE - GAP * (widest - 1)) / widest)));
  const height = rows.length * ROW + 24;

  const flowNodes: CardNode[] = useMemo(
    () => rows.flatMap((row, r) => {
      const rowWidth = row.length * card + (row.length - 1) * GAP;
      const start = (Math.max(width, rowWidth + 2 * SIDE) - rowWidth) / 2;
      return row.map((n, i) => ({
        id: n.id, type: 'card' as const, position: { x: start + i * (card + GAP), y: r * ROW + 16 },
        data: { node: n, earliest: n.id === earliestId, width: card }, draggable: false, connectable: false,
        ariaLabel: t('map.openNode', { label: n.label }),
      }));
    }),
    [rows, card, width, earliestId, t],
  );
  const flowEdges: LineEdge[] = useMemo(
    () => {
      // First-seen order: an edge appears with its target's place in the rows (rows are oldest observed first).
      const rank = new Map(rows.flat().map((n, i) => [n.id, i]));
      return edges.map((e) => ({
        id: e.id, source: e.from, target: e.to, type: 'line' as const, data: { label: e.label, width: card, order: rank.get(e.to) ?? 0 },
        markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_STYLE[e.label].stroke, width: 16, height: 16 },
      }));
    },
    [edges, card, rows],
  );

  return (
    <div ref={frame} role="region" aria-label={t('map.region')} style={{ height }} className="relative w-full overflow-hidden rounded-card border border-night bg-night bg-midnight shadow-lift [&_.react-flow__attribution]:bg-transparent [&_.react-flow__attribution_a]:text-periwinkle">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25 [background-image:linear-gradient(var(--night-2)_1px,transparent_1px),linear-gradient(90deg,var(--night-2)_1px,transparent_1px)] [background-size:24px_24px]" />
      {width > 0 && (
        <ReactFlow
          key={`${width}-${nodes.length}-${edges.length}`} // a new size or a new node fits the view again
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.04, maxZoom: 1 }} // never enlarged past full scale; shrunk only if it must be
          minZoom={0.4}
          maxZoom={2.5}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          zoomOnScroll={false} // the page scrolls; pinch or the trackpad's pinch zooms
          zoomOnDoubleClick={false}
          preventScrolling={false}
          onNodeClick={(_, n) => onOpen(n.id)}
        />
      )}
    </div>
  );
}
