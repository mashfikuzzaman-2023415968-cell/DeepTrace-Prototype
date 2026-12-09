// /app/spread (FR-5.1, 5.2, 5.7): the survivor's own sealed items grouped as "likely the same image", each group with
// when it was first and last seen and on which platforms. Only what the person sealed: nothing is searched or crawled.
// The person can take an item out of a group (and put it back); that choice is kept in case.ext.spread.
import { Image, Link2, Share2 } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { EvidenceItem } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { BottomActionBar, Button, Card, EmptyState, num, PageHeader, Skeleton, StatusBadge } from '@/core/ui';
import { ChildStopToggle } from '../components/ChildStop';
import { clusters, seenAt } from '../lib/clusters';
import { readExt, setUngrouped } from '../lib/spread';
import { useChildStop } from '../lib/useChildStop';
import { when } from '../lib/when';

/** The case's sealed items and the ones the person took out of a group. */
interface Loaded { items: EvidenceItem[]; ungrouped: string[] }

/** One sealed item: what it is, where it was, when it was seen, and the group action. */
function ItemRow({ item, action }: { item: EvidenceItem; action?: ReactNode }) {
  const { t } = useTranslation('spread');
  const lang = useUi((s) => s.lang);
  const Icon = item.kind === 'link' ? Link2 : Image;
  const where = item.context.url ?? item.context.account;
  return (
    <li className="flex flex-col gap-2 rounded-input border border-line bg-surface p-3">
      <div className="flex items-start gap-3">
        <Icon aria-hidden size={20} className="mt-0.5 shrink-0 text-muted" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-ui text-base font-medium text-ink">
            {item.context.platform
              ? t('map.pair', { a: t(item.kind === 'link' ? 'spread.link' : 'spread.picture'), b: t(`platform.${item.context.platform}`) })
              : t(item.kind === 'link' ? 'spread.link' : 'spread.picture')}
          </p>
          {where && <p className="break-all font-ui text-sm text-ink">{where}</p>}
          <p className="font-ui text-sm text-muted">{t('spread.sealedOn', { date: when(seenAt(item), lang) })}</p>
        </div>
      </div>
      {action}
    </li>
  );
}

/** `/app/spread`. */
export default function SpreadPage() {
  useChildStop();
  const { t } = useTranslation(['spread', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [data, setData] = useState<Loaded | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.listEvidence(), readExt()])
      .then(([items, ext]) => live && setData({ items, ungrouped: ext.ungrouped }))
      .catch(() => live && setData({ items: [], ungrouped: [] })); // locked: the shell takes over
    return () => { live = false; };
  }, []);

  const toggle = (id: string, out: boolean) => {
    setUngrouped(id, out)
      .then((ungrouped) => setData((d) => (d ? { ...d, ungrouped } : d)))
      .catch(() => {}); // locked: the shell takes over
  };

  const { groups, alone } = data ? clusters(data.items, data.ungrouped) : { groups: [], alone: [] };
  const out = new Set(data?.ungrouped);

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('spread.title')} subtitle={t('spread.intro')} />

      {!data ? (
        <Skeleton className="h-48 w-full" />
      ) : data.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Share2 size={26} />}
            title={t('spread.empty')}
            body={t('spread.emptyBody')}
            action={<Button onClick={() => navigate('/app/spread/link')}>{t('spread.addLink')}</Button>}
          />
        </Card>
      ) : (
        <>
          {groups.length > 0 && (
            <section aria-labelledby="spread-groups" className="flex flex-col gap-3">
              <h2 id="spread-groups" className="font-display text-xl text-ink">{t('spread.groupsTitle')}</h2>
              {groups.map((g) => (
                <Card key={g.items[0].id} className="flex flex-col gap-3">
                  <h3 className="font-ui text-base font-semibold text-ink">{t('spread.group', { count: g.items.length, n: num(g.items.length, lang) })}</h3>
                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex flex-col gap-0.5">
                      <dt className="font-ui text-sm text-muted">{t('spread.firstSeen')}</dt>
                      <dd className="font-ui text-base text-ink">{when(g.firstSeen, lang)}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="font-ui text-sm text-muted">{t('spread.lastSeen')}</dt>
                      <dd className="font-ui text-base text-ink">{when(g.lastSeen, lang)}</dd>
                    </div>
                  </dl>
                  {g.platforms.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {g.platforms.map((p) => <StatusBadge key={p}>{t(`platform.${p}`)}</StatusBadge>)}
                    </div>
                  )}
                  <ol className="flex flex-col gap-2">
                    {g.items.map((e) => (
                      <ItemRow
                        key={e.id}
                        item={e}
                        action={<Button variant="ghost" className="self-start" onClick={() => toggle(e.id, true)}>{t('spread.ungroup')}</Button>}
                      />
                    ))}
                  </ol>
                </Card>
              ))}
            </section>
          )}

          {alone.length > 0 && (
            <section aria-labelledby="spread-alone" className="flex flex-col gap-3">
              <h2 id="spread-alone" className="font-display text-xl text-ink">{t('spread.alone')}</h2>
              <ol className="flex flex-col gap-2">
                {alone.map((e) => (
                  <ItemRow
                    key={e.id}
                    item={e}
                    action={out.has(e.id) && (
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge>{t('spread.takenOut')}</StatusBadge>
                        <Button variant="ghost" onClick={() => toggle(e.id, false)}>{t('spread.regroup')}</Button>
                      </div>
                    )}
                  />
                ))}
              </ol>
            </section>
          )}

          <p className="font-ui text-sm text-muted">{t('spread.limit')}</p>
        </>
      )}

      <ChildStopToggle />

      <BottomActionBar>
        <Button block onClick={() => navigate('/app/spread/map')}>{t('spread.seeMap')}</Button>
        <Button block variant="secondary" onClick={() => navigate('/app/spread/link')}>{t('spread.addLink')}</Button>
        <Button block variant="ghost" onClick={() => navigate('/app/reports')}>{t('spread.reports')}</Button>
      </BottomActionBar>
    </main>
  );
}
