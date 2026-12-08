// Loads the active case's triage as an editable draft for S3 and S4, and saves it back.
import { useEffect, useState } from 'react';
import type { TriageAnswers } from '@/core/contracts';
import { caseStore } from '@/core/store';
import { EMPTY_DRAFT, fromTriage, toTriage, type IntakeDraft } from './triage';

/** The draft (null while loading), a setter, and `save`, which writes TriageAnswers and emits `triage:updated`. */
export function useIntake() {
  const [draft, setDraft] = useState<IntakeDraft | null>(null);
  const [prev, setPrev] = useState<TriageAnswers | null>(null);
  useEffect(() => {
    let live = true;
    caseStore.getActiveCase().then((c) => {
      if (!live) return;
      setPrev(c?.triage ?? null);
      setDraft(fromTriage(c?.triage));
    });
    return () => { live = false; };
  }, []);
  const save = (d: IntakeDraft) => caseStore.updateTriage(toTriage(d, prev));
  return { draft: draft ?? EMPTY_DRAFT, ready: draft !== null, setDraft, save };
}
