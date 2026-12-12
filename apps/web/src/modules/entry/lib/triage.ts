// Intake answers (S3, S4) to the shared TriageAnswers contract. Pure: the screens keep a draft, this shapes it.
import type { Situation, TriageAnswers, Wish } from '@/core/contracts';

/** The S3 and S4 answers as the screens hold them. Everything optional: every question can be skipped. */
export interface IntakeDraft {
  situations: Situation[];
  setting: TriageAnswers['setting'];
  hasOriginal: TriageAnswers['hasOriginal'];
  freeText: string;
  wishes: Wish[]; // order = the order tapped (first = most wanted)
  notReady: boolean;
}

/** A draft with every question skipped. Gender is never asked (D-13, proposal v3), so there is no gender field. */
export const EMPTY_DRAFT: IntakeDraft = {
  situations: [], setting: 'none', hasOriginal: 'unknown', freeText: '', wishes: [], notReady: false,
};

/** Shapes a draft into TriageAnswers. "I am helping someone" is both a situation and the `helper` flag. */
export function toTriage(d: IntakeDraft, prev?: TriageAnswers | null): TriageAnswers {
  const text = d.freeText.trim();
  return {
    situations: d.situations,
    wishes: d.wishes,
    setting: d.setting,
    survivorGender: 'prefer_not', // never asked or inferred (D-13); kept only because contracts are additive-only
    helper: d.situations.includes('helping_someone'),
    notReady: d.notReady,
    wantsCounselling: d.wishes.includes('talk'),
    policeRefused: prev?.policeRefused ?? false, // set later by the ladder, never asked at intake
    sharedPhone: prev?.sharedPhone ?? false,
    hasOriginal: d.hasOriginal,
    ...(text ? { freeText: text } : {}),
  };
}

/** The reverse, so a returning person sees their earlier answers. */
export function fromTriage(t: TriageAnswers | null | undefined): IntakeDraft {
  if (!t) return EMPTY_DRAFT;
  return {
    situations: t.situations, setting: t.setting, hasOriginal: t.hasOriginal,
    freeText: t.freeText ?? '', wishes: t.wishes, notReady: t.notReady,
  };
}
