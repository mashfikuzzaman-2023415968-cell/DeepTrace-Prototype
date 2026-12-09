// The escalation ladder of proposal 10.4 (FR-9.1) and the check-ins of 10.1 (FR-9.2), as pure functions: the page
// reads and writes through caseStore, everything it decides is here and tested (T-LADDER).
import type { Case, CheckIn, LadderStep, LadderStepId } from '@/core/contracts';

const HOUR = 3_600_000;

/** The four steps in order, each with its check time. These are our design, not legal deadlines (proposal 10.4). */
export const STEPS: { id: LadderStepId; check?: '24h' | '48-72h' | '7d'; hours?: number }[] = [
  { id: 'platform_report', check: '24h', hours: 24 },
  { id: 'stopncii', check: '48-72h', hours: 72 },
  { id: 'pcsw_complaint', check: '7d', hours: 7 * 24 },
  { id: 's40_tribunal' },
];

/** The saved steps, completed so all four are there in order (a new case has none until the ladder is first used). */
export function withDefaults(saved: LadderStep[]): LadderStep[] {
  return STEPS.map(({ id }) => saved.find((s) => s.id === id) ?? { id, status: 'not_started' });
}

/** Sets one step's status. Starting a step sets the time to check on it; any other status clears that time. */
export function setStatus(steps: LadderStep[], id: LadderStepId, status: LadderStep['status'], now = new Date()): LadderStep[] {
  const hours = STEPS.find((s) => s.id === id)?.hours;
  return steps.map((s) => {
    if (s.id !== id) return s;
    const next: LadderStep = { ...s, status };
    delete next.checkAt;
    if (status === 'in_progress' && hours) next.checkAt = new Date(now.getTime() + hours * HOUR).toISOString();
    return next;
  });
}

/** "Police refused?" (rule R7): the complaint step is escalated with the reason, which offers the s.40 route next. */
export function policeRefused(steps: LadderStep[]): LadderStep[] {
  return setStatus(steps, 'pcsw_complaint', 'escalated').map((s) => (s.id === 'pcsw_complaint' ? { ...s, note: 'police_refused' } : s));
}

/** The step to offer next: the first unfinished one after a step that ended (done, skipped or escalated). */
export function offered(steps: LadderStep[]): LadderStepId | null {
  const ended = (s: LadderStep) => s.status === 'done' || s.status === 'skipped' || s.status === 'escalated';
  const open = (s: LadderStep) => s.status === 'not_started' || s.status === 'in_progress';
  const lastEnded = steps.map(ended).lastIndexOf(true);
  if (lastEnded === -1) return steps.find(open)?.id ?? null;
  return steps.slice(lastEnded + 1).find(open)?.id ?? null;
}

/** The step a partner reply belongs to: the escalated or in-progress one furthest down the ladder. */
export function activeStep(steps: LadderStep[]): LadderStepId | null {
  const live = steps.filter((s) => s.status === 'in_progress' || s.status === 'escalated');
  return live.length ? live[live.length - 1].id : null;
}

/** Demo only: a fictional, content-free partner reply on the active step, kept as an i18n key ("reply.<step>"). */
export function simulateReply(steps: LadderStep[]): LadderStep[] {
  const id = activeStep(steps) ?? steps[0].id;
  return steps.map((s) => (s.id === id ? { ...s, simulatedReply: `reply.${id}` } : s));
}

/** Check-ins after a hand-over (proposal 10.1): 24 h, 72 h, 7 d, 14 d from the case's start. Content-free by type. */
export function scheduleCheckIns(c: Pick<Case, 'id' | 'createdAt' | 'contact'>): CheckIn[] {
  const at: [CheckIn['label'], number][] = [['24h', 24], ['72h', 72], ['7d', 7 * 24], ['14d', 14 * 24]];
  const start = Date.parse(c.createdAt);
  return at.map(([label, hours]) => ({
    id: `${c.id}-${label}`,
    caseId: c.id,
    dueAt: new Date(start + hours * HOUR).toISOString(),
    label,
    channel: c.contact.channel,
    state: 'scheduled',
    simulated: true,
  }));
}
