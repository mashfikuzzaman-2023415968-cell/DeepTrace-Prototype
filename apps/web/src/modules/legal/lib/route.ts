// The routing engine (FR-6.2, FR-6.3, spec 5.2). A pure function: the same answers always give the same plan, nothing
// is read or written here, so the tests can run it over every scenario and every combination of situations.
import type { PlanStep, RouteExtras, RuleId, Situation, TriageAnswers, Wish } from '@/core/contracts';
import { RULES } from './data';

/** What `route` needs beyond the answers: the in-memory extras, plus whether evidence is already sealed. */
export type RouteInput = RouteExtras & { hasEvidence?: boolean };

/** The engine's answer. `mediationAllowed` is the literal type `false`: R10 is guaranteed by the type itself. */
export interface RouteResult {
  firedRules: RuleId[];
  steps: PlanStep[];
  more: PlanStep[];
  legalCardIds: string[];
  mediationAllowed: false;
}

/** The answers of an intake where every question was skipped (spec 5.2: triage may be empty). */
export const EMPTY_TRIAGE: TriageAnswers = {
  situations: [], wishes: [], setting: 'none', survivorGender: 'prefer_not', helper: false, notReady: false,
  wantsCounselling: false, policeRefused: false, sharedPhone: false, hasOriginal: 'unknown',
};

/** Situations that make a case sexual-image abuse, so R10 (never mediation) applies. */
const ABUSE: Situation[] = ['image_online', 'fake_image', 'threat_to_share', 'money_demand', 'identity_exposure'];

type Pred = (t: TriageAnswers, x: RouteInput) => boolean;

/** The "fires when" column of spec 5.2, one predicate per rule. rules.yaml holds the same text for a lawyer. */
const FIRES: Record<RuleId, Pred> = {
  R1: (_, x) => x.danger === true,
  R2: (_, x) => x.under18 === 'yes' || x.under18 === 'unsure',
  R3: (t) => t.wishes.includes('remove'),
  R4: (t) => t.situations.includes('fake_image'),
  R5: (t) => t.situations.includes('money_demand'),
  R6: (t) => t.wishes.includes('police'),
  R7: (t) => t.policeRefused,
  R8: (t) => t.setting === 'university',
  R9: (t) => t.setting === 'factory',
  R10: (t) => t.situations.some((s) => ABUSE.includes(s)),
  R11: (t) => t.wishes.includes('not_sure') || t.notReady,
  R12: (t) => t.helper,
  // D-13 (proposal v3): gender is never asked, so the inclusive lawyer summary applies to every adult case; the child
  // path (R2) removes it below.
  R13: () => true,
  R14: (t) => t.wishes.includes('talk') || t.wantsCounselling,
  R15: (t) => t.situations.includes('threat_to_share') && !t.situations.includes('image_online'),
  R16: (_, x) => x.pendingMatch === true,
  R17: (t) => t.situations.includes('identity_exposure'),
};

/** One row of the step catalogue: class 0 urgent, 1 answers a wish, 2 support. */
interface CatalogueStep {
  id: string;
  cls: 0 | 1 | 2;
  wish?: Wish;
  fires: (r: Set<RuleId>, t: TriageAnswers) => boolean;
  action: PlanStep['action'];
}

const to = (path: string): PlanStep['action'] => ({ kind: 'route', to: path });

/** The step catalogue of spec 5.2, in catalogue order (the last tie-breaker). There is no mediation step, by design. */
const CATALOGUE: CatalogueStep[] = [
  { id: 'danger_call', cls: 0, fires: (r) => r.has('R1'), action: to('/app/danger') },
  { id: 'child_path', cls: 0, fires: (r) => r.has('R2'), action: to('/app/child') },
  { id: 'sextortion_mode', cls: 0, fires: (r) => r.has('R5'), action: to('/app/threat/prevent') },
  // R17: "support first, no police" is offered before anything else, then the threat path (proposal 10.3).
  { id: 'support_first', cls: 0, fires: (r) => r.has('R17'), action: to('/app/services') },
  { id: 'threat_path', cls: 0, fires: (r) => r.has('R15') || r.has('R17'), action: to('/app/threat') },
  { id: 'review_match', cls: 0, fires: (r) => r.has('R16'), action: to('/app/monitor') },
  { id: 'platform_report', cls: 1, wish: 'remove', fires: (r) => r.has('R3') || r.has('R4'), action: to('/app/reports') },
  { id: 'stopncii', cls: 1, wish: 'remove', fires: (r, t) => r.has('R3') && t.hasOriginal === 'yes',
    action: { kind: 'external', url: 'https://stopncii.org' } },
  { id: 'seal_evidence', cls: 1, wish: 'keep_proof', fires: (r, t) => r.has('R11') || t.wishes.includes('keep_proof'),
    action: to('/app/seal') },
  { id: 'talk', cls: 1, wish: 'talk', fires: (r) => r.has('R14'), action: { kind: 'tel', number: '109' } },
  { id: 'pcsw_pack', cls: 1, wish: 'police', fires: (r) => r.has('R6'), action: to('/app/pack') },
  { id: 's40_route', cls: 1, wish: 'police', fires: (r) => r.has('R7'), action: to('/app/law/csa-40') },
  { id: 'family_card', cls: 2, fires: (r) => r.has('R4'), action: to('/app/family-card') },
  { id: 'helplines', cls: 2, fires: () => false, action: to('/app/services') }, // only ever added by the floor
  { id: 'committee', cls: 2, fires: (r) => r.has('R8'), action: to('/app/services') },
  { id: 'factory_committee', cls: 2, fires: (r) => r.has('R9'), action: to('/app/services') },
  { id: 'authorisation', cls: 2, fires: (r) => r.has('R12'), action: to('/app/authorisation') },
];

/** Which rules put a step in the plan, for the "Why am I seeing this?" sheet. */
const STEP_RULES: Record<string, RuleId[]> = {
  danger_call: ['R1'], child_path: ['R2'], sextortion_mode: ['R5'], support_first: ['R17'], threat_path: ['R15', 'R17'], review_match: ['R16'],
  platform_report: ['R3', 'R4'], stopncii: ['R3'], seal_evidence: ['R11'], talk: ['R14'], pcsw_pack: ['R6'],
  s40_route: ['R7'], family_card: ['R4'], helplines: [], committee: ['R8'], factory_committee: ['R9'], authorisation: ['R12'],
};

const MAX_STEPS = 5;
const MIN_STEPS = 2;
const byId = (id: string) => CATALOGUE.find((c) => c.id === id)!;

/** Builds the plan for the given answers (spec 5.2). `triage` null means nothing was answered. */
export function route(triage: TriageAnswers | null, extras: RouteInput = {}): RouteResult {
  const t = triage ?? EMPTY_TRIAGE;
  const ruleIds = RULES.rules.map((r) => r.id);
  let firedRules = ruleIds.filter((id) => FIRES[id](t, extras));

  // R2, the child path, returns only itself (plus R1 if in danger): nothing else is offered and nothing is stored.
  const child = firedRules.includes('R2');
  if (child) firedRules = firedRules.filter((id) => id === 'R1' || id === 'R2');

  const fired = new Set(firedRules);
  let chosen = CATALOGUE.filter((c) => c.fires(fired, t));

  // Sort: class, then the position of the step's wish in the survivor's own order, then catalogue order.
  const wishPos = (c: CatalogueStep) => (c.wish && t.wishes.includes(c.wish) ? t.wishes.indexOf(c.wish) : Infinity);
  chosen = chosen
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.cls - b.c.cls || wishPos(a.c) - wishPos(b.c) || a.i - b.i)
    .map(({ c }) => c);

  // The floor: every question can be skipped, so the plan is never empty (the child path is its own single screen).
  if (!child && chosen.length < MIN_STEPS) {
    if (!chosen.some((c) => c.id === 'seal_evidence')) chosen.push(byId('seal_evidence'));
    chosen.push(byId('helplines'));
  }

  const all: PlanStep[] = chosen.map((c, i) => ({
    id: c.id,
    order: i + 1,
    titleKey: `step.${c.id}.title`,
    who: `step.${c.id}.who`,
    when: `step.${c.id}.when`,
    action: c.action,
    // A screen in the app can do the work; a phone call or an outside site is something the person does.
    mode: c.action.kind === 'route' ? 'do_it_for_me' : 'ill_do_it',
    fromRules: STEP_RULES[c.id].filter((r) => fired.has(r)),
    done: c.id === 'seal_evidence' && extras.hasEvidence === true,
  }));

  const legalCardIds = [...new Set(RULES.rules.filter((r) => fired.has(r.id)).flatMap((r) => r.cards))];
  return { firedRules, steps: all.slice(0, MAX_STEPS), more: all.slice(MAX_STEPS), legalCardIds, mediationAllowed: false };
}
