// `/app/pack`: choose what goes into the evidence pack (FR-7.1 to 7.4). Nothing is chosen until the person chooses it;
// accounts appear only when marked for this pack in the registry, signals only when marked on the signals screen.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Case, EvidenceItem, PackVariant, RegistryEntry } from '@/core/contracts';
import { caseStore, type Redaction, suggestRedactions } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { BottomActionBar, Button, ChoiceChips, date, EmptyState, EvidenceLabel, Field, PageHeader, Skeleton, TextInput, Toggle } from '@/core/ui';
import type { PackChoice } from '../lib/model';
import { LayeredPages } from '@/core/graphics';

const VARIANTS: PackVariant[] = ['pcsw', 'lawyer'];

/** The choice form. Preview saves the choice in `case.ext.pack` and opens the print page. */
export default function PackPage() {
  const { t } = useTranslation(['pack', 'registry', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [data, setData] = useState<{ c: Case; evidence: EvidenceItem[]; registry: RegistryEntry[]; graphTexts: string[] } | null>(null);
  const [choice, setChoice] = useState<PackChoice>({ variant: 'pcsw', evidenceIds: [], registryIds: [], includeSignals: false, includeStory: false });

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getActiveCase(), caseStore.listEvidence(), caseStore.listRegistry(), caseStore.getExt<PackChoice>('pack'), caseStore.getGraph()])
      .then(([c, evidence, registry, saved, graph]) => {
        if (!live) return;
        if (!c) return navigate('/app/home', { replace: true }); // no case yet: the hub starts one
        setData({ c, evidence, registry, graphTexts: graph.nodes.flatMap((n) => [n.label, n.url ?? '']) });
        if (saved) setChoice(saved); // coming back from the preview keeps what was chosen
      })
      .catch(() => live && navigate('/app/home', { replace: true })); // locked: the shell takes over
    return () => { live = false; };
  }, [navigate]);

  if (!data) return <main className="mx-auto max-w-app px-4 pt-2"><Skeleton className="h-64 w-full" /></main>;

  const set = (patch: Partial<PackChoice>) => setChoice({ ...choice, ...patch });
  const accounts = data.registry.filter((r) => r.includeIn.includes(choice.variant));
  const hasSignals = data.evidence.some((e) => choice.evidenceIds.includes(e.id) && e.signals?.includeInPack);
  const hasStory = Boolean(data.c.triage?.freeText);
  const hasNotes = data.evidence.some((e) => choice.evidenceIds.includes(e.id) && e.context.note);
  const hasGraph = data.graphTexts.length > 0;
  const itemLabel = (e: EvidenceItem) =>
    [t(`registry:kind.${e.kind}`), e.context.platform && t(`registry:platform.${e.context.platform}`), date(e.sealedAt, lang)].filter(Boolean).join(' · ');
  const who = (r: RegistryEntry) => r.username || r.profileUrl || r.postUrl || '';
  // Redaction review (CP-14 step 7): suggestions from what this pack or a hand-over could carry. The person's own words
  // (story, captions, notes) get every pattern; links and account names get only phone and email.
  const picked = data.evidence.filter((e) => choice.evidenceIds.includes(e.id));
  const suggestions = suggestRedactions(
    [...(choice.includeStory && data.c.triage?.freeText ? [data.c.triage.freeText] : []), ...picked.flatMap((e) => [e.context.caption ?? '', e.context.note ?? ''])],
    [...picked.flatMap((e) => [e.context.url ?? '', e.context.account ?? '']), ...accounts.filter((r) => choice.registryIds.includes(r.id)).map(who),
      ...(choice.includeGraph ? data.graphTexts : [])],
  );
  const hidden = (s: Redaction) => (choice.redactions ?? []).some((x) => x.value === s.value);
  const toggleHide = (s: Redaction, on: boolean) =>
    set({ redactions: on ? [...(choice.redactions ?? []), s] : (choice.redactions ?? []).filter((x) => x.value !== s.value) });

  const preview = async () => {
    // A switch that cannot apply is saved as off, so a hidden choice never reaches the pack.
    const saved: PackChoice = { ...choice, registryIds: choice.registryIds.filter((id) => accounts.some((r) => r.id === id)),
      includeSignals: choice.includeSignals && hasSignals, includeStory: choice.includeStory && hasStory,
      includeNotes: Boolean(choice.includeNotes) && hasNotes, includeGraph: Boolean(choice.includeGraph) && hasGraph,
      redactions: (choice.redactions ?? []).filter((x) => suggestions.some((s) => s.value === x.value)) };
    await caseStore.setExt('pack', saved);
    if (saved.redactions?.length) await caseStore.appendCustody({ action: 'redaction_applied', detail: String(saved.redactions.length) });
    await Promise.all(saved.evidenceIds.map((evidenceId) => caseStore.appendCustody({ evidenceId, action: 'included_in_pack', detail: saved.variant })));
    navigate('/app/pack/print');
  };

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-40 pt-2">
      <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} art={<LayeredPages assemble className="h-full w-full" />} />

      <section className="flex flex-col gap-2">
        <h2 className="font-ui text-base font-medium text-ink">{t('variant.q')}</h2>
        <ChoiceChips<PackVariant> label={t('variant.q')} value={choice.variant} onChange={(variant) => variant && set({ variant })}
          options={VARIANTS.map((v) => ({ value: v, label: t(`variant.${v}`) }))} />
        <p className="text-sm text-muted">{t('variant.coming')}</p>
      </section>

      <Field label={t('recipient.label')} hint={t('recipient.hint')}>
        {(c) => <TextInput {...c} value={choice.recipient ?? ''} autoComplete="off" maxLength={80} onChange={(e) => set({ recipient: e.target.value })} />}
      </Field>

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-ui text-base font-medium text-ink">{t('evidence.q')}</h2>
          {data.evidence.length > 0 && (
            <Button variant="ghost" onClick={() => set({ evidenceIds: data.evidence.map((e) => e.id) })}>{t('evidence.all')}</Button>
          )}
        </div>
        {data.evidence.length === 0
          ? <EmptyState title={t('evidence.none')} action={<Button onClick={() => navigate('/app/seal')}>{t('seal')}</Button>} />
          : <ChoiceChips<string> multiple label={t('evidence.q')} value={choice.evidenceIds} onChange={(evidenceIds) => set({ evidenceIds })}
              options={data.evidence.map((e) => ({ value: e.id, label: itemLabel(e) }))} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-ui text-base font-medium text-ink">{t('registry.q')}</h2>
        <p className="text-sm text-muted">{accounts.length ? t('registry.hint') : t('registry.none')}</p>
        {accounts.map((r) => (
          <div key={r.id} className="flex flex-col gap-1 rounded-card border border-edge bg-surface p-3">
            <EvidenceLabel label={r.label} />
            <Toggle checked={choice.registryIds.includes(r.id)} label={who(r)}
              onCheckedChange={(on) => set({ registryIds: on ? [...choice.registryIds, r.id] : choice.registryIds.filter((x) => x !== r.id) })} />
          </div>
        ))}
      </section>

      {hasSignals && <Toggle checked={choice.includeSignals} onCheckedChange={(includeSignals) => set({ includeSignals })} label={t('signals.label')} description={t('signals.hint')} />}
      {hasGraph && <Toggle checked={Boolean(choice.includeGraph)} onCheckedChange={(includeGraph) => set({ includeGraph })} label={t('graph.label')} description={t('graph.hint')} />}
      {hasNotes && <Toggle checked={Boolean(choice.includeNotes)} onCheckedChange={(includeNotes) => set({ includeNotes })} label={t('notes.label')} description={t('notes.hint')} />}
      {hasStory && <Toggle checked={choice.includeStory} onCheckedChange={(includeStory) => set({ includeStory })} label={t('story.label')} description={t('story.hint')} />}

      <section className="flex flex-col gap-2" data-testid="redact-review">
        <h2 className="font-ui text-base font-medium text-ink">{t('redact.title')}</h2>
        <p className="text-sm text-muted">{t('redact.hint')}</p>
        <Toggle checked disabled onCheckedChange={() => undefined} label={t('redact.kind.image_preview')} description={t('redact.imageAlways')} />
        {suggestions.length === 0
          ? <p className="text-sm text-muted" data-testid="redact-none">{t('redact.none')}</p>
          : suggestions.map((s) => (
              <div key={s.value} data-testid="redact-suggestion">
                <Toggle checked={hidden(s)} onCheckedChange={(on) => toggleHide(s, on)} label={t(`redact.kind.${s.kind}`)} description={s.value} />
              </div>
            ))}
      </section>

      <BottomActionBar>
        <Button block disabled={choice.evidenceIds.length === 0} onClick={() => void preview()}>{t('preview')}</Button>
        <Button variant="secondary" block onClick={() => navigate('/app/home')}>{t('core:notNow')}</Button>
      </BottomActionBar>
    </main>
  );
}
