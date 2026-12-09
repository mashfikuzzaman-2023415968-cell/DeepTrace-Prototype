// T-LADDER (spec 9): the default ladder; "police refused" escalates step 3 and offers step 4; check-ins carry no content.
import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '@/core/demo/scenarios';
import { offered, policeRefused, scheduleCheckIns, setStatus, simulateReply, withDefaults } from './ladder';

const NOW = new Date('2026-12-10T09:00:00.000Z');

describe('T-LADDER', () => {
  it('a new case gets the four steps of proposal 10.4, in order, not started; step 1 is offered', () => {
    const steps = withDefaults([]);
    expect(steps.map((s) => s.id)).toEqual(['platform_report', 'stopncii', 'pcsw_complaint', 's40_tribunal']);
    expect(steps.every((s) => s.status === 'not_started')).toBe(true);
    expect(offered(steps)).toBe('platform_report');
  });

  it('"police refused" marks step 3 escalated with police_refused (R7) and offers step 4', () => {
    const steps = policeRefused(withDefaults([]));
    expect(steps[2]).toMatchObject({ id: 'pcsw_complaint', status: 'escalated', note: 'police_refused' });
    expect(offered(steps)).toBe('s40_tribunal');
  });

  it('starting a step sets its check time (24 h for the platform report); finishing clears it', () => {
    let steps = setStatus(withDefaults([]), 'platform_report', 'in_progress', NOW);
    expect(steps[0].checkAt).toBe('2026-12-11T09:00:00.000Z');
    steps = setStatus(steps, 'platform_report', 'done', NOW);
    expect(steps[0].checkAt).toBeUndefined();
    expect(offered(steps)).toBe('stopncii');
  });

  it('a simulated partner reply lands on the step furthest down that is live', () => {
    const steps = simulateReply(policeRefused(setStatus(withDefaults([]), 'platform_report', 'in_progress', NOW)));
    expect(steps.find((s) => s.simulatedReply)?.id).toBe('pcsw_complaint');
  });

  it('check-ins at 24 h, 72 h, 7 d and 14 d are simulated and carry nothing about the case', () => {
    const c = { id: 'c1', createdAt: NOW.toISOString(), contact: { channel: 'none' as const } };
    const ins = scheduleCheckIns(c);
    expect(ins.map((i) => i.label)).toEqual(['24h', '72h', '7d', '14d']);
    expect(ins[3].dueAt).toBe('2026-12-24T09:00:00.000Z');
    for (const i of ins) {
      expect(Object.keys(i).sort()).toEqual(['caseId', 'channel', 'dueAt', 'id', 'label', 'simulated', 'state']);
      expect(i).toMatchObject({ state: 'scheduled', simulated: true });
    }
  });

  it('S5 (police refused) seeds step 3 escalated, so step 4 is offered', () => {
    const steps = withDefaults(SCENARIOS['s5-police-refuse'].records!.ladder);
    expect(steps[2]).toMatchObject({ status: 'escalated', note: 'police_refused' });
    expect(offered(steps)).toBe('s40_tribunal');
  });
});
