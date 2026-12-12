// `/app/registry`: the private account registry of this case (FR-14.1 to 14.5). Grouped by platform; the person
// chooses per entry which pack it goes into. Never a public list, never matched against other cases.
import { Lock, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { PackVariant, Platform, RegistryEntry } from '@/core/contracts';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, Card, date, EmptyState, EvidenceLabel, num, PageHeader, Skeleton, Toggle } from '@/core/ui';
import { due, fingerprintFor, markRemoved, recheck, type Removal } from '../lib/removal';
import { PACKS, PLATFORMS } from '../lib/validate';

/** The name a person recognises: the username, else the profile link, else the post link. */
const who = (e: Pick<RegistryEntry, 'username' | 'profileUrl' | 'postUrl'>) => e.username || e.profileUrl || e.postUrl || '';

/** The list, grouped by platform in a fixed order, with the pack toggles on each entry. */
export default function RegistryPage() {
  const { t } = useTranslation(['registry', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [entries, setEntries] = useState<RegistryEntry[] | null>(null);
  const [saving, setSaving] = useState<string | null>(null); // one save per entry at a time, so two taps never race
  const [removal, setRemoval] = useState<Record<string, Removal>>({});
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let live = true;
    caseStore.listRegistry().then((r) => live && setEntries(r), () => live && setEntries([]));
    return () => { live = false; };
  }, []);

  /** Adds or removes one pack for one entry; the store keeps the rest of the entry as it is. */
  const togglePack = async (e: RegistryEntry, p: PackVariant, on: boolean) => {
    setSaving(e.id);
    try {
      const includeIn = on ? [...e.includeIn, p] : e.includeIn.filter((x) => x !== p);
      const saved = await caseStore.upsertRegistry({ ...e, includeIn });
      setEntries((list) => list?.map((x) => (x.id === e.id ? saved : x)) ?? null);
    } finally {
      setSaving(null);
    }
  };

  /** Saves one entry and shows the saved copy. */
  const save = async (e: RegistryEntry) => {
    const saved = await caseStore.upsertRegistry(e);
    setEntries((list) => list?.map((x) => (x.id === e.id ? saved : x)) ?? null);
  };

  /** Re-opens every reported post link, one at a time; a page that is gone is marked removed with today's date. */
  const checkRemoved = async () => {
    setChecking(true);
    try {
      const evidence = await caseStore.listEvidence();
      for (const e of (entries ?? []).filter(due)) {
        const r = await recheck(e, fingerprintFor(e, evidence));
        setRemoval((m) => ({ ...m, [e.id]: r }));
        if (r === 'gone') await save(markRemoved(e));
      }
    } finally {
      setChecking(false);
    }
  };

  const groups = PLATFORMS.map((p) => [p, (entries ?? []).filter((e) => e.platform === p)] as [Platform, RegistryEntry[]])
    .filter(([, list]) => list.length > 0);
  const add = <Button onClick={() => navigate('/app/registry/edit')}><Plus aria-hidden size={18} />{t('add')}</Button>;

  return (
    <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-12 pt-2">
      <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />
      <p className="flex items-start gap-2 rounded-card bg-primary-soft p-4 text-ink" data-testid="registry-private-note">
        <Lock aria-hidden size={18} className="mt-1 shrink-0 text-primary" />
        {t('privateNote')}
      </p>

      {entries === null && <Skeleton className="h-28 w-full" />}
      {entries?.some(due) && (
        <Card className="flex flex-col gap-3 p-4" data-testid="removal-check">
          <h2 className="font-display text-lg text-ink">{t('removal.title')}</h2>
          <p className="text-muted">{t('removal.body')}</p>
          <Button variant="secondary" className="self-start" disabled={checking} onClick={() => void checkRemoved()} data-testid="removal-run">
            <RefreshCw aria-hidden size={18} />{checking ? t('removal.running') : t('removal.run')}
          </Button>
        </Card>
      )}
      {entries?.length === 0 && <EmptyState title={t('empty.title')} body={t('empty.body')} action={add} />}

      {groups.map(([platform, list]) => (
        <section key={platform} className="flex flex-col gap-3">
          <h2 className="font-display text-lg text-ink">{t(`platform.${platform}`)}</h2>
          {list.map((e) => (
            <Card key={e.id} className="flex flex-col gap-3 p-4" data-testid="registry-entry">
              <div className="flex flex-wrap items-center gap-2">
                <EvidenceLabel label={e.label} />
                <span className="text-sm text-muted">{t(`incident.${e.incident}`)}</span>
              </div>
              <p className="break-all font-semibold text-ink">{who(e)}</p>
              <p className="text-sm text-muted">
                {t('seenOn', { date: date(e.observedAt, lang) })} · {t('evidenceCount', { n: num(e.evidenceIds.length, lang), count: e.evidenceIds.length })}
                {e.reportStatus && <> · {t(`report.${e.reportStatus.state}`)}</>}
                {e.reportStatus?.state === 'removed' && <> · {date(e.reportStatus.updatedAt, lang)}</>}
              </p>
              {removal[e.id] && (
                <div className="flex flex-col gap-2 rounded-card bg-primary-soft p-3 text-ink" role="status" data-testid="removal-result" data-result={removal[e.id]}>
                  <p>{t(`removal.result.${removal[e.id]}`)}</p>
                  {removal[e.id] === 'picture_gone' && e.reportStatus?.state !== 'removed' && (
                    <Button variant="ghost" className="self-start" onClick={() => void save(markRemoved(e))}>{t('removal.confirm')}</Button>
                  )}
                </div>
              )}
              <div className="flex flex-col gap-2 border-t border-edge pt-3">
                {PACKS.map((p) => (
                  <Toggle key={p} checked={e.includeIn.includes(p)} onCheckedChange={(on) => void togglePack(e, p, on)} disabled={saving === e.id} label={t(`pack.${p}`)} />
                ))}
              </div>
              <Button variant="ghost" className="self-start" onClick={() => navigate(`/app/registry/edit/${e.id}`)}>{t('edit')}</Button>
            </Card>
          ))}
        </section>
      ))}

      {entries && entries.length > 0 && <div>{add}</div>}
    </main>
  );
}
