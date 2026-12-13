// Discover: choose approved sources, start a scan, watch its real progress (polled from the server, source by source),
// then review each candidate. Nothing becomes part of the case until the person accepts it.
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, num, SimulatedBadge, Skeleton, StatusBadge, TextArea } from '@/core/ui';
import { type Client, type Coverage, DONE, errorCode, type Occurrence, type Scan } from '../lib/api';
import { mirror } from '../lib/mirror';

/** Props: the case client, the scan to follow (started elsewhere, e.g. "Run the check now"), and a change callback. */
export interface DiscoverProps { c: Client; scanId?: string | null; onChange: () => void }

/** How a candidate matched, in words (never a percentage). */
export function MatchLine({ o }: { o: Occurrence }) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  if (o.sha256_match) return <>{t('match.exact')}</>;
  if (o.match_method === 'phash') return <>{t('match.phash', { d: num(o.phash_distance ?? 0, lang) })}</>;
  if (o.match_method === 'embedding') return <>{t('match.embedding', { s: num(o.embedding_similarity ?? 0, lang, { minimumFractionDigits: 2 }) })}</>;
  return <>{t(`method.${o.match_method}`)}</>;
}

/** The discover tab. */
export function Discover({ c, scanId, onChange }: DiscoverProps) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [sources, setSources] = useState<Coverage[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [scan, setScan] = useState<Scan | null>(null);
  const [cands, setCands] = useState<Occurrence[] | null>(null);
  const [links, setLinks] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchCands = useCallback(async () => {
    const [p, u] = await Promise.all([c.candidates('PENDING_REVIEW'), c.candidates('UNCERTAIN')]);
    return [...(p.ok ? p.data.items : []), ...(u.ok ? u.data.items : [])];
  }, [c]);
  const loadCands = useCallback(() => fetchCands().then(setCands), [fetchCands]);

  useEffect(() => {
    c.coverage().then((r) => {
      if (!r.ok) return;
      setSources(r.data);
      setChosen(r.data.filter((s) => s.scannable).map((s) => s.id));
    });
    c.scans().then((r) => r.ok && r.data[0] && setScan(r.data[0]));
    fetchCands().then(setCands);
  }, [c, fetchCands]);

  useEffect(() => {
    if (scanId) c.scan(scanId).then((r) => r.ok && setScan(r.data));
  }, [c, scanId]);

  // Poll the running scan; stop when it reaches a final state.
  const running = scan && !DONE.includes(scan.status);
  useEffect(() => {
    if (!running || !scan) return;
    const id = setInterval(async () => {
      const r = await c.scan(scan.id);
      if (!r.ok) return;
      setScan(r.data);
      if (DONE.includes(r.data.status)) { loadCands(); onChange(); }
    }, 700);
    return () => clearInterval(id);
  }, [running, scan, c, loadCands, onChange]);

  const start = async () => {
    setBusy(true);
    const r = await c.startScan(chosen);
    setBusy(false);
    if (r.ok) setScan(r.data);
    else toast(t(`err.${errorCode(r)}`, { defaultValue: t('err.generic') }), 'error');
  };

  const review = async (o: Occurrence, action: 'accept' | 'reject' | 'mark-uncertain') => {
    const r = await c.review(o.id, action);
    if (!r.ok) return toast(t('err.generic'), 'error');
    if (action === 'accept') {
      await mirror(r.data).catch(() => undefined); // the server record stands even if the local copy fails
      toast(t('review.added'), 'success');
    }
    loadCands();
    onChange();
  };

  const addLinks = async () => {
    const urls = [...new Set(links.split(/\s+/).filter((u) => /^https:\/\/\S+\.\S+/.test(u)))];
    if (!urls.length) return toast(t('links.shape'), 'error');
    const r = await c.links(urls);
    if (!r.ok) return toast(t('err.generic'), 'error');
    setLinks('');
    toast(t('links.added', { n: num(r.data.length, lang) }), 'success');
    onChange();
  };

  const n = (x: number) => num(x, lang);
  const sum = (k: 'items_inspected' | 'exact_matches' | 'phash_candidates' | 'embedding_candidates' | 'items_skipped') =>
    scan?.sources.reduce((a, s) => a + s[k], 0) ?? 0;
  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-display text-lg text-ink">{t('scan.title')}</h2>
        <p className="text-sm text-muted">{t('scan.hint')}</p>
        {!sources ? <Skeleton className="h-16 w-full" /> : (
          <ChoiceChips<string> multiple label={t('scan.title')} value={chosen} onChange={setChosen}
            options={sources.filter((s) => s.scannable).map((s) => ({ value: s.id, label: s.name }))} />
        )}
        <Button onClick={start} disabled={busy || !!running || chosen.length === 0} data-testid="scan-start">
          {running ? t('scan.running') : t('scan.start')}
        </Button>
      </Card>

      {scan && (
        <Card className="flex flex-col gap-3 p-5" data-testid="scan-progress" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg text-ink">{t('scan.progress')}</h2>
            <span data-testid="scan-status" data-status={scan.status}><StatusBadge tone={running ? 'info' : scan.status === 'COMPLETED' ? 'success' : 'warn'}>{t(`scanStatus.${scan.status}`, { defaultValue: scan.status })}</StatusBadge></span>
          </div>
          <p className="text-sm text-ink" data-testid="scan-counts">
            {/* the server totals the scan only when it ends, so the live numbers are the sum of its sources */}
            {t('scan.counts', { items: n(sum('items_inspected')), exact: n(sum('exact_matches')), phash: n(sum('phash_candidates')), emb: n(sum('embedding_candidates')), skipped: n(sum('items_skipped')) })}
          </p>
          <ul className="flex flex-col gap-2">
            {scan.sources.map((s) => (
              <li key={s.source_id} className="flex flex-col gap-1 rounded-input border border-line p-3">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{s.name}</span>
                  {s.simulated && <SimulatedBadge />}
                  <StatusBadge tone={s.status === 'COMPLETED' ? 'success' : s.status === 'RUNNING' || s.status === 'PENDING' ? 'info' : 'warn'}>
                    {t(`scanStatus.${s.status}`, { defaultValue: s.status })}{s.status === 'RUNNING' && s.phase ? ` · ${t(`phase.${s.phase.replace(' ', '_')}`, { defaultValue: s.phase })}` : ''}
                  </StatusBadge>
                </span>
                <span className="text-sm text-muted">
                  {t('scan.sourceCounts', { seen: n(s.items_inspected), found: n(s.exact_matches + s.phash_candidates + s.embedding_candidates), dup: n(s.duplicates_suppressed) })}
                </span>
                {Object.entries(s.skipped_reasons).map(([k, v]) => (
                  <span key={k} className="text-sm text-muted">{t('scan.skipped', { n: n(v), why: t(`skip.${k}`, { defaultValue: k }) })}</span>
                ))}
                {s.failure_code && <span className="text-sm text-accent-ink">{t(`skip.${s.failure_code}`, { defaultValue: s.failure_code })}</span>}
              </li>
            ))}
            {scan.sources_denied.map((d) => (
              <li key={d.source_id} className="rounded-input border border-line p-3 text-sm text-muted">
                {t('scan.denied', { id: d.source_id, why: t(`deny.${d.reason}`, { defaultValue: d.reason }) })}
              </li>
            ))}
          </ul>
          {running && <Button variant="secondary" onClick={() => c.cancel(scan.id).then((r) => r.ok && setScan(r.data))}>{t('scan.cancel')}</Button>}
        </Card>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="exp-review">
        <h2 id="exp-review" className="font-display text-lg text-ink">{t('review.title')}</h2>
        <p className="text-sm text-muted">{t('review.hint')}</p>
        {!cands ? <Skeleton className="h-24 w-full" /> : cands.length === 0 ? <p className="text-muted">{t('review.none')}</p> : (
          <ul className="flex flex-col gap-3" data-testid="candidates">
            {cands.map((o) => (
              <li key={o.id}>
                <Card className="flex flex-col gap-2 p-4" data-testid="candidate">
                  <span className="flex flex-wrap items-center gap-2">
                    <Link to={`/app/exposure/occurrence/${o.id}`} className="break-words font-semibold text-primary underline">{o.title ?? o.canonical_url}</Link>
                    {o.simulated && <SimulatedBadge />}
                    {o.review_status === 'UNCERTAIN' && <StatusBadge tone="neutral">{t('reviewStatus.UNCERTAIN')}</StatusBadge>}
                  </span>
                  <span className="text-sm text-muted">{o.source_name}</span>
                  <span className="break-all text-sm text-muted">{o.canonical_url}</span>
                  <span className="text-sm text-ink"><MatchLine o={o} /></span>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => review(o, 'accept')} data-testid="accept">{t('review.accept')}</Button>
                    <Button variant="secondary" onClick={() => review(o, 'reject')} data-testid="reject">{t('review.reject')}</Button>
                    {o.review_status !== 'UNCERTAIN' && <Button variant="ghost" onClick={() => review(o, 'mark-uncertain')}>{t('review.unsure')}</Button>}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg text-ink">{t('links.title')}</h2>
        <p className="text-sm text-muted">{t('links.hint')}</p>
        <TextArea aria-label={t('links.title')} value={links} onChange={(e) => setLinks(e.target.value)} rows={3} autoCapitalize="off" spellCheck={false} />
        <Button variant="secondary" onClick={addLinks} disabled={!links.trim()}>{t('links.add')}</Button>
      </Card>
    </div>
  );
}
