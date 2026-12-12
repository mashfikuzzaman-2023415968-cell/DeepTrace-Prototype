// The personal preventive plan (FR-13.5, proposal 6.5 B5 and B6): rule-based, never AI-written. The rules themselves
// run in the legal module (`legal.api.route`); this file turns the fired rules and the threat answers into steps, and
// puts the steps that could alert someone who shares the phone at the end, folded away (B2).
import type { PlanStep, RouteExtras, RuleId, Situation, TriageAnswers } from '@/core/contracts';
import { isCloseBy, wantsMoney, type ThreatExt } from './store';

/** The two functions of the legal module's api this plan needs. */
export interface LegalApi {
  route: (t: TriageAnswers | null, x?: RouteExtras) => { firedRules: RuleId[]; legalCardIds: string[] };
  service: (id: string) => { number?: string; url?: string } | undefined;
}

/** One step of the threat plan. `alerts`: doing it could be noticed by the person (blocking, changing passwords). */
export interface ThreatStep { id: string; action?: PlanStep['action']; alerts: boolean }

/** The plan: steps for now, steps for later (shared phone only), legal routes, and the rules behind them. */
export interface ThreatPlan {
  now: ThreatStep[];
  later: ThreatStep[];
  legalCardIds: string[];
  /** PCSW and legal aid, as tap-to-call steps. */
  support: ThreatStep[];
  firedRules: RuleId[];
  /** B2 said the person is close by: the alerting steps are in `later` and the exit is made large. */
  closeBy: boolean;
  /** The rules could not run: the page shows the helplines only (fail closed). */
  fallback: boolean;
}

/** The inputs: the case's answers, the threat answers, and the in-memory flags (never stored). */
export interface ThreatInput { triage: TriageAnswers | null; ext: ThreatExt; under18?: boolean; danger?: boolean }

const EMPTY: TriageAnswers = {
  situations: [], wishes: [], setting: 'none', survivorGender: 'prefer_not', helper: false, notReady: false,
  wantsCounselling: false, policeRefused: false, sharedPhone: false, hasOriginal: 'unknown',
};

/** The B1 taps, said in the triage's words, so the same rules fire (R15 threat, R5 money or more pictures, R17 identity). */
function withThreat(t: TriageAnswers, ext: ThreatExt): TriageAnswers {
  const add: Situation[] = [];
  if (ext.kinds?.includes('share')) add.push('threat_to_share');
  if (wantsMoney(ext)) add.push('money_demand');
  if (ext.kinds?.includes('identity')) add.push('identity_exposure');
  return { ...t, situations: [...new Set([...t.situations, ...add])] };
}

/** Builds the threat plan. With no legal api, or if it throws, it returns `fallback` and no steps. */
export function threatPlan(input: ThreatInput, legal: LegalApi | undefined): ThreatPlan {
  const empty: ThreatPlan = { now: [], later: [], legalCardIds: [], support: [], firedRules: [], closeBy: false, fallback: true };
  if (!legal) return empty;
  try {
    const t = withThreat(input.triage ?? EMPTY, input.ext);
    const { firedRules, legalCardIds } = legal.route(t, { danger: input.danger, under18: input.under18 ? 'yes' : undefined });
    const fired = new Set(firedRules);

    // A number or a site comes only from the legal directory; if it is not there the step is left out, never guessed.
    const tel = (id: string, service: string): ThreatStep[] => {
      const n = legal.service(service)?.number;
      return n ? [{ id, action: { kind: 'tel', number: n }, alerts: false }] : [];
    };
    const site = (id: string, service: string): ThreatStep[] => {
      const url = legal.service(service)?.url;
      return url ? [{ id, action: { kind: 'external', url }, alerts: false }] : [];
    };
    const step = (id: string, alerts = false, to?: string): ThreatStep => ({ id, alerts, ...(to ? { action: { kind: 'route', to } } : {}) });

    // Under 18 (R2): Take It Down, 1098 and 109 only. Nothing else is offered and nothing is stored (proposal 8.4).
    if (fired.has('R2')) {
      const now = [step('take_it_down'), ...tel('child_line', 'child-helpline'), ...tel('women_children', 'women-children')];
      return { now, later: [], legalCardIds: [], support: [], firedRules, closeBy: false, fallback: false };
    }

    const all: ThreatStep[] = [
      // R17: a confidential support service that does not involve the police comes first (proposal 10.3).
      ...(fired.has('R17') ? [step('support_first', false, '/app/services')] : []),
      ...(fired.has('R5') ? [step('dont_pay')] : []),
      ...(fired.has('R5') && input.ext.paid ? tel('bank', 'bangladesh-bank') : []),
      step('keep_chat'),
      step('seal', false, '/app/seal?source=threat'),
      step('block', true),
      step('report'),
      step('secure', true, '/app/threat/accounts'),
      // StopNCII hashes on the survivor's own device before anything is shared: adults with the original only [19].
      ...(fired.has('R15') && t.hasOriginal === 'yes' ? site('stopncii', 'stopncii') : []),
    ];

    // B2: if the person lives with her or uses her phone, anything that could alert them waits until it is safe.
    const closeBy = isCloseBy(input.ext, t);
    const now = closeBy ? all.filter((s) => !s.alerts) : all;
    const later = closeBy ? all.filter((s) => s.alerts) : [];
    const support = [...tel('pcsw', 'pcsw'), ...tel('nlaso', 'nlaso')];
    return { now, later, legalCardIds: legalCardIds.filter((c) => c !== 'child'), support, firedRules, closeBy, fallback: false };
  } catch {
    return empty;
  }
}
