// T-DELPOLICY (spec 9.1): never by default; 30 or 90 days unopened deletes everything at the next visit to the
// unlock screen, before any PIN; every unlock moves the deadline; Delete everything clears the policy too.
import { beforeEach, describe, expect, it } from 'vitest';
import { caseStore, session } from '@/core/store';
import { checkDeletionPolicy, markOpened, readPolicy, setPolicy } from './deletion';

const DAY = 86_400_000;
const t0 = new Date('2026-12-12T10:00:00.000Z');
const at = (days: number) => new Date(t0.getTime() + days * DAY);

describe('T-DELPOLICY', () => {
  beforeEach(async () => {
    await caseStore.wipeAll();
    await session.setPin('2468');
    await caseStore.createCase('bn');
  });

  it('is never by default and never deletes', async () => {
    expect(readPolicy()).toBe('never');
    expect(await checkDeletionPolicy(at(10_000))).toBe(false);
    expect(await caseStore.getActiveCase()).toBeTruthy();
  });

  it('keeps the case before the deadline and deletes everything after it', async () => {
    setPolicy(30, t0);
    expect(await checkDeletionPolicy(at(29))).toBe(false);
    expect(await caseStore.getActiveCase()).toBeTruthy();
    expect(await checkDeletionPolicy(at(30))).toBe(true);
    expect(await session.hasPin()).toBe(false);
    expect(readPolicy()).toBe('never'); // wipeAll cleared the policy with everything else
  });

  it('every unlock moves the deadline forward', async () => {
    setPolicy(90, t0);
    markOpened(at(80));
    expect(await checkDeletionPolicy(at(100))).toBe(false);
    expect(await checkDeletionPolicy(at(170))).toBe(true);
  });

  it('treats a garbled value as never', async () => {
    localStorage.setItem('dt.expire', '{"days":7,"at":"x"}');
    expect(readPolicy()).toBe('never');
    expect(await checkDeletionPolicy(at(1000))).toBe(false);
  });
});
