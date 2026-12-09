// Withdraw a hand-over (FR-12.1, p4 fix): the server is asked to delete it; only a confirmed delete (or "already
// gone") is recorded, so a failed call can be tried again.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/core/api';
import { caseStore, session } from '@/core/store';
import { withdrawHandover, withdrawnHandovers } from './privacy';

beforeEach(async () => {
  vi.restoreAllMocks();
  await caseStore.wipeAll();
  await session.setPin('2468');
  await caseStore.createCase('bn');
});

describe('withdrawHandover', () => {
  it('deletes the server copy and records the withdrawal', async () => {
    const del = vi.spyOn(api, 'del').mockResolvedValue({ ok: true, status: 204, data: undefined });
    expect(await withdrawHandover('h/1')).toEqual(expect.any(String));
    expect(del).toHaveBeenCalledWith('/referral/handovers/h%2F1');
    expect(Object.keys(await withdrawnHandovers())).toEqual(['h/1']);
  });

  it('404 (already gone) counts as withdrawn', async () => {
    vi.spyOn(api, 'del').mockResolvedValue({ ok: false, status: 404, error: 'http' });
    expect(await withdrawHandover('h2')).toEqual(expect.any(String));
  });

  it('a server that cannot be reached records nothing', async () => {
    vi.spyOn(api, 'del').mockResolvedValue({ ok: false, error: 'network' });
    expect(await withdrawHandover('h3')).toBeNull();
    expect(await withdrawnHandovers()).toEqual({});
  });
});
