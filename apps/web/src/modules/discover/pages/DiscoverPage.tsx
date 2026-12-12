// `/app/discover` Find copies (CP-14, spec 8.6 step 3; proposal 6.0 steps 1 and 3; FR-1.7, FR-5.4, FR-5.8).
// From a sealed picture or a pasted link, look for copies and edited copies in a small, authorised, fictional
// collection (fingerprints only), and trace the picture across public links on the live internet (CP-15, TraceSection).
// Edited copies need the AI check, which runs only after an unticked consent box is ticked. Nothing joins the case
// until the person taps "Add to my case".
import { ExternalLink, ScanSearch, Search, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { DiscoverMatch, EvidenceItem } from '@/core/contracts';
import { sha256Hex } from '@/core/crypto';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, ChoiceChips, date, EmptyState, Field, num, PageHeader, SimulatedBadge, Skeleton, StatusBadge, TextInput, time, Toggle } from '@/core/ui';
import { TraceSection } from '../components/TraceSection';
import { lookUp, saveLink, search, searchable, type SearchResult, type UrlResult } from '../lib/discover';

type SignalsApi = { runAiCheck: (item: EvidenceItem, file: Blob) => Promise<{ embedding?: number[] }> };
type SpreadApi = { addCollectionMatch: (m: DiscoverMatch, evidenceId?: string) => Promise<unknown> };

/** Find copies: choose a sealed picture or paste a link, search, review, add on tap. */
export default function DiscoverPage() {
  const { t } = useTranslation(['discover', 'registry', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const under18 = useUi((s) => s.under18);
  const [items, setItems] = useState<EvidenceItem[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const [url, setUrl] = useState('');
  const [found, setFound] = useState<UrlResult | null>(null);
  const [savedLink, setSavedLink] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<'shape' | 'notFound' | 'offline' | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [added, setAdded] = useState<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    caseStore.listEvidence()
      .then((all) => live && setItems(searchable(all)))
      .catch(() => live && navigate('/app/home', { replace: true })); // locked or no case: the shell takes over
    return () => { live = false; };
  }, [navigate]);

  const item = items?.find((e) => e.id === chosen);

  /** Runs the search for the chosen item, after the AI check if the person asked for edited copies. */
  const findForItem = async (it: EvidenceItem, file?: Blob) => {
    setBusy(true);
    setFailed(false);
    try {
      let embedding = it.embedding;
      if (!embedding && edited) {
        const blob = file ?? (await caseStore.getBlob(it.id));
        if (!blob) { picker.current?.click(); return; } // not kept on this phone: the person picks the same file again
        embedding = (await getModuleApi<SignalsApi>('signals')?.runAiCheck(it, blob))?.embedding;
        setItems((prev) => prev?.map((e) => (e.id === it.id ? { ...e, ...(embedding ? { embedding } : {}) } : e)) ?? prev);
      }
      const r = await search({ phash: it.phash!, sha256: it.sha256, embedding });
      setResult(r);
      setFailed(!r);
    } finally {
      setBusy(false);
    }
  };

  const picked = async (f: File | undefined) => {
    if (!f || !item) return;
    const same = (await sha256Hex(new Uint8Array(await f.arrayBuffer()))) === item.sha256;
    setMismatch(!same);
    if (same) await findForItem(item, f);
  };

  const look = async () => {
    setBusy(true);
    setUrlError(null);
    setFound(null);
    setResult(null);
    try {
      const r = await lookUp(url);
      if (!r.ok) return setUrlError(r.reason);
      setFound(r.result);
      const s = await search({ phash: r.result.phash, sha256: r.result.sha256, embedding: r.result.embedding });
      setResult(s);
      setFailed(!s);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!found) return;
    const it = await saveLink(found);
    setSavedLink(it.id);
  };

  const add = async (m: DiscoverMatch) => {
    // The person's own item is linked to the post only when the file itself matches (exact) or for the saved link.
    const evidenceId = found && m.url === found.post.url ? savedLink ?? undefined : m.matchType === 'exact' ? item?.id : undefined;
    await getModuleApi<SpreadApi>('spread')?.addCollectionMatch(m, evidenceId);
    setAdded((a) => [...a, m.id]);
  };

  const header = <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />;

  if (under18) {
    return (
      <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-12 pt-2">
        {header}
        <EmptyState title={t('childStop.title')} body={t('childStop.body')} action={<Button onClick={() => navigate('/app/child')}>{t('childStop.go')}</Button>} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-16 pt-2">
      {header}
      <p role="note" className="flex items-start gap-3 rounded-card border border-line bg-surface p-4 text-ink" data-testid="discover-honesty">
        <SimulatedBadge className="shrink-0" />
        <span>{t('honesty')}</span>
      </p>

      {/* 1. a sealed picture */}
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-display text-lg text-ink">{t('pick.title')}</h2>
        {!items ? <Skeleton className="h-16 w-full" /> : items.length === 0 ? (
          <EmptyState title={t('pick.none')} action={<Button onClick={() => navigate('/app/seal')}>{t('pick.seal')}</Button>} />
        ) : (
          <>
            <ChoiceChips<string> label={t('pick.title')} value={chosen} onChange={(v) => { setChosen(v); setResult(null); setFound(null); }}
              options={items.map((e) => ({ value: e.id, label: itemLabel(e) }))} />
            {item && (item.embedding
              ? <p className="text-sm text-muted">{t('edited.ready')}</p>
              : item.sha256 && <Toggle checked={edited} onCheckedChange={setEdited} label={t('edited.toggle')} description={t('edited.hint')} />)}
            <input ref={picker} type="file" accept="image/*" hidden data-testid="discover-file"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void picked(f); }} />
            {mismatch && <p role="alert" className="text-danger">{t('mismatch')}</p>}
            <Button className="self-start" disabled={!item || busy} onClick={() => item && void findForItem(item)} data-testid="discover-search">
              <Search aria-hidden size={18} />{busy ? t('searching') : t('search')}
            </Button>
            {item?.sha256 && (
              <Button variant="ghost" className="self-start" onClick={() => navigate(`/app/signals/${item.id}`)} data-testid="discover-ai-check">
                <ScanSearch aria-hidden size={18} />{t('aiCheck')}
              </Button>
            )}
          </>
        )}
      </Card>

      {/* 2. or a link */}
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-display text-lg text-ink">{t('url.title')}</h2>
        <Field label={t('url.label')} hint={t('url.hint')} error={urlError ? t(`url.${urlError}`) : undefined}>
          {(c) => <TextInput {...c} type="url" inputMode="url" autoCapitalize="off" autoComplete="off" spellCheck={false} maxLength={300}
            value={url} onChange={(e) => setUrl(e.target.value)} data-testid="discover-url" />}
        </Field>
        <Button variant="secondary" className="self-start" disabled={!url.trim() || busy} onClick={() => void look()} data-testid="discover-lookup">{t('url.button')}</Button>
        {found && (
          <div className="flex flex-col gap-2 rounded-card border border-line bg-primary-soft p-4">
            <p className="font-semibold text-ink">{t('url.found')}</p>
            <p className="break-all text-ink">{t(`registry:platform.${found.post.platform}`)} · {found.post.handle} · {date(found.post.postedAt, lang)}</p>
            {savedLink
              ? <StatusBadge tone="success" className="self-start">{t('url.saved')}</StatusBadge>
              : <Button variant="secondary" className="self-start" onClick={() => void save()}>{t('url.save')}</Button>}
          </div>
        )}
      </Card>

      {/* 3. live: trace it on the internet (CP-15) */}
      <TraceSection
        fp={item?.phash ? { phash: item.phash, sha256: item.sha256, embedding: item.embedding } : found ? { phash: found.phash, sha256: found.sha256, embedding: found.embedding } : null}
        evidenceId={item?.id ?? savedLink ?? undefined}
        picture={async () => (item ? (await caseStore.getBlob(item.id)) ?? null : null)}
      />

      {/* 4. results */}
      {failed && <p role="alert" className="text-danger">{t('offline')}</p>}
      {result && (
        <section className="flex flex-col gap-3" aria-labelledby="discover-results" data-testid="discover-results">
          <h2 id="discover-results" className="font-display text-xl text-ink">{t('results.title')}</h2>
          <p className="text-muted">{t('results.count', { n: num(result.matches.length, lang), size: num(result.collection.size, lang) })}</p>
          {result.matches.length === 0 && <p className="text-ink">{t('results.none')}</p>}
          <ol className="flex flex-col gap-3">
            {result.matches.map((m) => (
              <li key={m.id}>
                <Card className="flex flex-col gap-2 p-4" data-testid="discover-match" data-match={m.matchType}>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={m.similarity === 'likely_same' ? 'warn' : 'info'}>{t(`similarity.${m.similarity}`)}</StatusBadge>
                    <SimulatedBadge />
                  </div>
                  {m.earliestObserved && (
                    <p className="flex items-center gap-2 font-ui text-sm font-semibold text-accent-ink" data-testid="earliest-observed">
                      <Star aria-hidden size={16} className="shrink-0" />{t('earliest')}
                    </p>
                  )}
                  <p className="font-semibold text-ink">{t(`registry:platform.${m.platform}`)} · <span className="break-all">{m.handle}</span></p>
                  <p className="text-sm text-muted">{t('posted', { date: date(m.postedAt, lang), time: time(m.postedAt, lang) })} · {t(`how.${m.matchType}`)}</p>
                  <p className="flex items-center gap-1 break-all text-sm text-muted"><ExternalLink aria-hidden size={14} className="shrink-0" />{m.url}</p>
                  {added.includes(m.id)
                    ? <StatusBadge tone="success" className="self-start">{t('added')}</StatusBadge>
                    : <Button variant="secondary" className="self-start" onClick={() => void add(m)} data-testid="discover-add">{t('add')}</Button>}
                </Card>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">{t('addHint')}</p>
          {added.length > 0 && <Button className="self-start" onClick={() => navigate('/app/spread/map')}>{t('map')}</Button>}
        </section>
      )}
    </main>
  );

  function itemLabel(e: EvidenceItem) {
    return [t(`registry:kind.${e.kind}`), e.context.platform && t(`registry:platform.${e.context.platform}`), e.context.account, date(e.sealedAt, lang)]
      .filter(Boolean).join(' · ');
  }
}
