// /app/spread/map (FR-5.6, spec 8.2): the evidence-labelled map of where the content was seen. The map itself is
// lazy (it brings @xyflow/react); the legend, the honest note and the same nodes as a list are always on the page,
// so the meaning never depends on the drawing.
import { ChevronRight, Share2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { DistEdge, DistNode, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { BottomActionBar, Button, Card, EmptyState, PageHeader, Skeleton } from '@/core/ui';
import { useChildStop } from '../lib/useChildStop';
import { MapLegend } from '../components/MapLegend';
import { NodeSheet } from '../components/NodeSheet';
import { byObserved, earliest, nodeParts, observedAt } from '../lib/graph';
import { when } from '../lib/when';

const MapView = lazy(() => import('../components/MapView'));

/** The map, read once from the store. */
interface Loaded { nodes: DistNode[]; edges: DistEdge[]; registry: RegistryEntry[] }

/** `/app/spread/map`. */
export default function SpreadMapPage() {
  useChildStop();
  const { t } = useTranslation(['spread', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [data, setData] = useState<Loaded | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getGraph(), caseStore.listRegistry()])
      .then(([g, registry]) => live && setData({ nodes: g.nodes, edges: g.edges, registry }))
      .catch(() => live && setData({ nodes: [], edges: [], registry: [] })); // locked: the shell takes over; else an empty map
    return () => { live = false; };
  }, []);

  const ordered = data ? [...data.nodes].sort(byObserved) : [];
  const first = data ? earliest(data.nodes) : undefined;

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('map.title')} subtitle={t('map.intro')} onBack={() => navigate('/app/spread')} />
      {!data ? (
        <Skeleton className="h-72 w-full" />
      ) : data.nodes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Share2 size={26} />}
            title={t('map.empty')}
            body={t('map.emptyBody')}
            action={<Button onClick={() => navigate('/app/spread/link')}>{t('spread.addLink')}</Button>}
          />
        </Card>
      ) : (
        <>
          <Suspense fallback={<Skeleton className="h-72 w-full" />}>
            <MapView nodes={data.nodes} edges={data.edges} earliestId={first?.id} onOpen={setOpen} />
          </Suspense>
          <MapLegend />
          <p className="font-ui text-base text-ink">{t('map.note')}</p>
          <section aria-labelledby="map-order" className="flex flex-col gap-2">
            <h2 id="map-order" className="font-display text-xl text-ink">{t('map.order')}</h2>
            <ol className="flex flex-col gap-2">
              {ordered.map((n) => {
                const p = nodeParts(n);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(n.id)}
                      className="flex min-h-11 w-full items-center gap-3 rounded-input border border-line bg-surface px-3 py-2 text-left hover:bg-primary-soft"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="break-all font-ui text-base font-medium text-ink">
                          {t('map.pair', { a: t(`platform.${p.platform}`), b: p.sub ? `${p.sub}/${p.main}` : p.main })}
                        </span>
                        <span className="font-ui text-sm text-muted">
                          {n.id === first?.id ? t('map.pair', { a: t('map.earliest'), b: when(observedAt(n), lang) }) : when(observedAt(n), lang)}
                        </span>
                      </span>
                      <ChevronRight aria-hidden size={20} className="shrink-0 text-muted" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
      {data && (
        <NodeSheet
          node={data.nodes.find((n) => n.id === open) ?? null}
          nodes={data.nodes}
          edges={data.edges}
          registry={data.registry}
          onClose={() => setOpen(null)}
        />
      )}
      <BottomActionBar>
        <Button block onClick={() => navigate('/app/reports')}>{t('spread.reports')}</Button>
        <Button block variant="ghost" onClick={() => navigate('/app/spread/link')}>{t('spread.addLink')}</Button>
      </BottomActionBar>
    </main>
  );
}
