// Keeps the saved plan in step with the case (FR-6.2): runs the engine over the stored answers and the in-memory
// extras, and saves the result through caseStore (which announces `plan:updated`).
import type { Plan } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { RULES } from './data';
import { route } from './route';

// Refreshes run one after another, so a slow early refresh can never overwrite a later, fresher plan
// (during a demo seed, triage and several evidence events arrive within milliseconds).
let queue: Promise<unknown> = Promise.resolve();

async function build(): Promise<Plan | null> {
  const kase = await caseStore.getActiveCase();
  if (!kase) return null;
  const [evidence, alerts, previous] = await Promise.all([caseStore.listEvidence(), caseStore.listAlerts(), caseStore.getPlan()]);
  // danger and under18 live only in memory (core/state); they are read here and never written to the plan's inputs.
  const { danger, under18 } = useUi.getState();
  const result = route(kase.triage, {
    danger,
    under18: under18 ? 'yes' : undefined,
    pendingMatch: alerts.some((a) => a.status === 'pending_review'),
    hasEvidence: evidence.length > 0,
  });
  // A step the survivor marked "I will do it" and then done stays done when the plan is rebuilt.
  const doneBefore = new Set([...(previous?.steps ?? []), ...(previous?.more ?? [])].filter((s) => s.done).map((s) => s.id));
  const keepDone = <T extends { id: string; done: boolean }>(s: T): T => ({ ...s, done: s.done || doneBefore.has(s.id) });
  const plan: Plan = {
    caseId: kase.id,
    generatedAt: new Date().toISOString(),
    rulesVersion: RULES.version,
    firedRules: result.firedRules,
    steps: result.steps.map(keepDone),
    more: result.more.map(keepDone),
    mediationAllowed: false,
    legalCardIds: result.legalCardIds,
  };
  await caseStore.setPlan(plan);
  return plan;
}

/** Rebuilds and saves the active case's plan. Resolves null when locked or when no case exists (nothing to plan yet). */
export function refreshPlan(): Promise<Plan | null> {
  const run = queue.then(build).catch(() => null); // locked or no case: fail quietly, the plan page shows helplines
  queue = run;
  return run;
}

/** Marks one step done or not done ("I will do it"), keeping the rest of the plan as it is. */
export async function setStepDone(stepId: string, done: boolean): Promise<void> {
  // No case yet (the starting plan is only shown, not saved): there is nothing to mark.
  const plan = await caseStore.getPlan().catch(() => null);
  if (!plan) return;
  const flip = <T extends { id: string; done: boolean }>(s: T): T => (s.id === stepId ? { ...s, done } : s);
  await caseStore.setPlan({ ...plan, steps: plan.steps.map(flip), more: plan.more.map(flip) });
}
