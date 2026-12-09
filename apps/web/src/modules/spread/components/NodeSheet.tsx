// The bottom sheet for one map node (spec 8.2): its link (as text: the app never opens it), channel, times, views,
// its connections with their evidence labels, and its registry label. Simulated where the data is fictional.
import { useTranslation } from 'react-i18next';
import type { DistEdge, DistNode, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { EvidenceLabel, num, Sheet, SimulatedBadge } from '@/core/ui';
import { channelOf } from '../lib/graph';
import { when } from '../lib/when';

/** Props: the node (or none, closed), the whole map for its connections, and the case's registry. */
export interface NodeSheetProps {
  node: DistNode | null;
  nodes: DistNode[];
  edges: DistEdge[];
  registry: RegistryEntry[];
  onClose: () => void;
}

/** The registry entry that lists this node: its post link, or its channel or page. */
function entryFor(n: DistNode, registry: RegistryEntry[]): RegistryEntry | undefined {
  const channel = channelOf(n);
  return registry.find((r) => r.postUrl === n.url || r.profileUrl === n.url)
    ?? (channel ? registry.find((r) => r.platform === 'telegram' && r.username?.toLowerCase() === channel) : undefined);
}

/** Details of one node in a sheet from the bottom. */
export function NodeSheet({ node, nodes, edges, registry, onClose }: NodeSheetProps) {
  const { t } = useTranslation('spread');
  const lang = useUi((s) => s.lang);
  if (!node) return null;

  const label = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const mine = edges.filter((e) => e.from === node.id || e.to === node.id);
  const entry = entryFor(node, registry);
  const rows: [string, string][] = [];
  if (node.url) rows.push([t('sheet.link'), node.url]);
  const channel = channelOf(node);
  if (channel) rows.push([t('sheet.channel'), channel]);
  if (node.postedAt) rows.push([t('sheet.posted'), when(node.postedAt, lang)]);
  rows.push([t('sheet.seen'), when(node.firstSeenAt, lang)]);
  if (node.views !== undefined) rows.push([t('sheet.views'), num(node.views, lang)]);

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={node.label}>
      {node.simulated && <SimulatedBadge className="self-start" />}
      <dl className="flex flex-col gap-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5">
            <dt className="font-ui text-sm font-medium text-muted">{k}</dt>
            <dd className="break-all font-ui text-base text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {mine.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-ui text-base font-semibold text-ink">{t('sheet.edges')}</h3>
          <ul className="flex flex-col gap-1">
            {mine.map((e) => (
              <li key={e.id} className="font-ui text-base text-ink">
                {t('map.pair', {
                  a: t(`map.edge.${e.label}`),
                  b: e.from === node.id ? t('sheet.to', { label: label(e.to) }) : t('sheet.from', { label: label(e.from) }),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-2 pb-4">
        <h3 className="font-ui text-base font-semibold text-ink">{t('sheet.registry')}</h3>
        {entry ? <EvidenceLabel label={entry.label} className="self-start" /> : <p className="font-ui text-base text-muted">{t('sheet.notListed')}</p>}
      </section>
    </Sheet>
  );
}
