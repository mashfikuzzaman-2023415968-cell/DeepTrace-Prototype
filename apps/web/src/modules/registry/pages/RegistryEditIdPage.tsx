// `/app/registry/edit/:id?`: add or edit one account entry (FR-14.1 to 14.3). Exactly one label, nothing preselected;
// "Officially verified" only with an authority's reference; no free-text notes about the person (validateEntry).
import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import type { EvidenceItem, IncidentType, Platform, RegistryEntry, RegistryLabel } from '@/core/contracts';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { BottomActionBar, Button, ChoiceChips, date, Field, PageHeader, Sheet, Skeleton, TextInput } from '@/core/ui';
import { INCIDENTS, LABELS, PLATFORMS, validateEntry, type EntryDraft, type EntryError } from '../lib/validate';

/** `datetime-local` wants local "YYYY-MM-DDTHH:mm"; the store keeps ISO. */
const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

type Form = Omit<EntryDraft, 'label' | 'platform' | 'incident'> &
  { label: RegistryLabel | null; platform: Platform | null; incident: IncidentType | null };

const EMPTY: Form = { username: '', profileUrl: '', postUrl: '', platform: null, observedAt: new Date().toISOString(),
  incident: null, label: null, labelEvidence: '', evidenceIds: [], includeIn: [] };

/** The form. Save validates first and shows every problem at once; Delete asks before removing. */
export default function RegistryEditIdPage() {
  const { id } = useParams();
  const { t } = useTranslation(['registry', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [form, setForm] = useState<Form | null>(id ? null : EMPTY);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [errors, setErrors] = useState<EntryError[]>([]);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.listEvidence(), id ? caseStore.listRegistry() : Promise.resolve([] as RegistryEntry[])])
      .then(([ev, reg]) => {
        if (!live) return;
        setEvidence(ev);
        if (!id) return;
        const found = reg.find((e) => e.id === id);
        if (!found) return navigate('/app/registry', { replace: true }); // unknown id: back to the list
        setForm({ ...EMPTY, ...found }); // caseId rides along; upsertRegistry always sets it to the active case
      })
      .catch(() => {
        // an entry that cannot be read must never become a blank form (saving it would create a duplicate)
        if (!live) return;
        if (id) navigate('/app/registry', { replace: true });
        else setForm(EMPTY);
      });
    return () => { live = false; };
  }, [id, navigate]);

  if (!form) return <main className="mx-auto max-w-app px-4 pt-2"><Skeleton className="h-64 w-full" /></main>;

  const set = (patch: Partial<Form>) => { setForm({ ...form, ...patch }); setErrors([]); };
  const trim = (s?: string) => (s?.trim() ? s.trim() : undefined);

  const save = async () => {
    const draft = { ...form, username: trim(form.username), profileUrl: trim(form.profileUrl), postUrl: trim(form.postUrl),
      labelEvidence: form.label === 'officially_verified' ? trim(form.labelEvidence) : undefined } as EntryDraft;
    for (const k of Object.keys(draft) as (keyof EntryDraft)[]) if (draft[k] === undefined) delete draft[k];
    const found = validateEntry(draft);
    if (found.length) return setErrors(found);
    await caseStore.upsertRegistry(draft);
    navigate('/app/registry', { replace: true });
  };
  const remove = async () => {
    if (id) await caseStore.removeRegistry(id);
    navigate('/app/registry', { replace: true });
  };
  const err = (k: EntryError) => (errors.includes(k) ? t(`error.${k}`) : undefined);
  const itemLabel = (e: EvidenceItem) =>
    [t(`kind.${e.kind}`), e.context.platform && t(`platform.${e.context.platform}`), date(e.sealedAt, lang)].filter(Boolean).join(' · ');

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-40 pt-2">
      <PageHeader title={t(id ? 'editTitle' : 'addTitle')} subtitle={t('formHint')} onBack={() => navigate('/app/registry')} />

      <Field label={t('field.username')} hint={t('field.usernameHint')} error={err('identity')}>
        {(c) => <TextInput {...c} value={form.username ?? ''} autoComplete="off" maxLength={100} onChange={(e) => set({ username: e.target.value })} />}
      </Field>
      <Field label={t('field.profileUrl')} error={err('url')}>
        {(c) => <TextInput {...c} type="url" inputMode="url" value={form.profileUrl ?? ''} autoComplete="off" maxLength={500} onChange={(e) => set({ profileUrl: e.target.value })} />}
      </Field>
      <Field label={t('field.postUrl')}>
        {(c) => <TextInput {...c} type="url" inputMode="url" value={form.postUrl ?? ''} autoComplete="off" maxLength={500} onChange={(e) => set({ postUrl: e.target.value })} />}
      </Field>

      <Question title={t('field.platform')} error={err('platform')}>
        <ChoiceChips<Platform> label={t('field.platform')} value={form.platform} onChange={(platform) => set({ platform })}
          options={PLATFORMS.map((v) => ({ value: v, label: t(`platform.${v}`) }))} />
      </Question>

      <Field label={t('field.time')} error={err('time')}>
        {(c) => <TextInput {...c} type="datetime-local" value={toLocal(form.observedAt)} max={toLocal(new Date().toISOString())}
          onChange={(e) => e.target.value && set({ observedAt: new Date(e.target.value).toISOString() })} />}
      </Field>

      <Question title={t('field.incident')} error={err('incident')}>
        <ChoiceChips<IncidentType> label={t('field.incident')} value={form.incident} onChange={(incident) => set({ incident })}
          options={INCIDENTS.map((v) => ({ value: v, label: t(`incident.${v}`) }))} />
      </Question>

      <Question title={t('field.label')} hint={t('field.labelHint')} error={err('label')}>
        <ChoiceChips<RegistryLabel> label={t('field.label')} value={form.label} onChange={(label) => set({ label })}
          options={LABELS.map((v) => ({ value: v, label: t(`core:label.${v}`) }))} />
      </Question>
      {form.label === 'officially_verified' && (
        <Field label={t('field.authority')} hint={t('field.authorityHint')} error={err('authority')}>
          {(c) => <TextInput {...c} value={form.labelEvidence ?? ''} autoComplete="off" maxLength={120} onChange={(e) => set({ labelEvidence: e.target.value })} />}
        </Field>
      )}

      {evidence.length > 0 && (
        <Question title={t('field.evidence')}>
          <ChoiceChips<string> multiple label={t('field.evidence')} value={form.evidenceIds} onChange={(evidenceIds) => set({ evidenceIds })}
            options={evidence.map((e) => ({ value: e.id, label: itemLabel(e) }))} />
        </Question>
      )}

      <p role="note" className="flex items-start gap-2 rounded-card border border-edge bg-surface p-4 text-sm text-ink">
        <AlertTriangle aria-hidden size={18} className="mt-0.5 shrink-0 text-accent-ink" />
        {t('falseCase')}
      </p>
      {id && <Button variant="ghost" className="self-start text-danger" onClick={() => setConfirm(true)}>{t('delete')}</Button>}

      <BottomActionBar>
        <Button block onClick={() => void save()}>{t('save')}</Button>
        <Button variant="secondary" block onClick={() => navigate('/app/registry')}>{t('core:notNow')}</Button>
      </BottomActionBar>
      <Sheet open={confirm} onOpenChange={setConfirm} title={t('deleteTitle')} description={t('deleteBody')}
        footer={<>
          <Button variant="danger" block onClick={() => void remove()}>{t('delete')}</Button>
          <Button variant="secondary" block onClick={() => setConfirm(false)}>{t('core:cancel')}</Button>
        </>} />
    </main>
  );
}

/** A chip question with its visible heading, an optional hint and its error. */
function Question({ title, hint, error, children }: { title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-ui text-base font-medium text-ink">{title}</h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      {children}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
