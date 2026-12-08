// T-FAILCLOSED, part two (spec 9.1): a corrupt file seals nothing and sends nothing; the custody entries; the
// receipt. Every real step is replaced, so no decoder, canvas, crypto or model is needed; the store is the real one.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/core/api';
import { caseStore, session } from '@/core/store';
import {
  isLink, prepare, ReceiptError, requestReceipt, sealLink, sealPicture, toContext, UnreadableFileError, type PrepareDeps,
} from './seal';

const PNG = new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], { type: 'image/png' });
const JPEG = new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' });
const SHA = 'a'.repeat(64);
const PHASH = 'bbe9c016ed9344ac';
const RECEIPT = { sha256: SHA, serverTime: '2026-12-08T02:41:00.000Z', sig: 'b'.repeat(64) };

/** The real steps, replaced. */
function deps(over: Partial<PrepareDeps> = {}): Partial<PrepareDeps> {
  return {
    readBytes: async () => new Uint8Array([1, 2, 3]).buffer,
    decode: async () => ({ width: 960, height: 640 }) as ImageBitmap,
    sha256Hex: async () => SHA,
    phash: () => PHASH,
    check: async () => 'safe',
    ...over,
  };
}

/** The real model is never loaded in these tests. */
const loader = async (): Promise<never> => {
  throw new Error('the real model must not load in a test');
};

const actions = async (id: string) => (await caseStore.listCustody()).filter((e) => e.evidenceId === id).map((e) => [e.action, e.detail]);

beforeEach(async () => {
  await caseStore.wipeAll();
  await session.setPin('2468');
  await caseStore.createCase('bn');
});
afterEach(() => vi.restoreAllMocks());

describe('prepare (T-FAILCLOSED)', () => {
  it('a corrupt file is unreadable: nothing is sealed and nothing is sent', async () => {
    const post = vi.spyOn(api, 'post');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const corrupt = new Blob(['this is not a picture'], { type: 'image/png' });
    const badDecode = deps({ decode: async () => { throw new Error('bad image'); } });
    const badRead = deps({ readBytes: async () => { throw new Error('read failed'); } });
    await expect(prepare(corrupt, loader, badDecode)).rejects.toBeInstanceOf(UnreadableFileError);
    await expect(prepare(corrupt, loader, badRead)).rejects.toBeInstanceOf(UnreadableFileError);
    expect(await caseStore.listEvidence()).toEqual([]);
    expect(await caseStore.listCustody()).toEqual([]);
    expect(post).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('a failed fingerprint step seals nothing', async () => {
    const noDigest = deps({ sha256Hex: async () => { throw new Error('digest failed'); } });
    const noCanvas = deps({ phash: () => { throw new Error('no canvas'); } });
    await expect(prepare(PNG, loader, noDigest)).rejects.toThrow('digest failed');
    await expect(prepare(PNG, loader, noCanvas)).rejects.toThrow('no canvas');
    expect(await caseStore.listEvidence()).toEqual([]);
  });

  it('computes both fingerprints on the phone and reads the size', async () => {
    expect(await prepare(PNG, loader, deps())).toMatchObject({ sha256: SHA, phash: PHASH, bytes: 3, width: 960, height: 640, nsfw: 'safe' });
  });

  it('frees the decoded picture when done, even when a step fails', async () => {
    const close = vi.fn();
    const decode = async () => ({ width: 960, height: 640, close }) as unknown as ImageBitmap;
    await prepare(PNG, loader, deps({ decode }));
    await expect(prepare(PNG, loader, deps({ decode, sha256Hex: async () => { throw new Error('digest failed'); } }))).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(2);
  });
});

describe('sealPicture and sealLink', () => {
  it('stores the item with its fingerprints and details, keeps a safe picture, and writes two custody entries', async () => {
    const context = toContext({ url: ' https://facebook.com/fake.page.demo/posts/101 ', platform: 'facebook', account: '@fake_profile_21', firstSeen: '2026-12-05', caption: '' });
    const item = await sealPicture(await prepare(PNG, loader, deps()), context, 'survivor');
    expect(item).toMatchObject({
      kind: 'screenshot', source: 'survivor', sha256: SHA, phash: PHASH, nsfw: 'safe', mime: 'image/png',
      context: { url: 'https://facebook.com/fake.page.demo/posts/101', platform: 'facebook', account: '@fake_profile_21' },
    });
    expect(new Date(item.context.firstSeenAt!).getDate()).toBe(5); // that day, in the phone's own time zone
    expect(item.blobId).toBeTruthy();
    expect(await caseStore.getBlob(item.id)).toBeInstanceOf(Blob);
    expect(await actions(item.id)).toEqual([
      ['sealed', 'sha256 of file recorded'],
      ['context_added', 'link, platform, account, first seen'], // which fields, never their values
    ]);
    expect(await caseStore.verifyCustody()).toEqual({ ok: true });
  });

  it('keeps no picture when the check is not sure, and writes no detail entry without details', async () => {
    for (const nsfw of ['unsure', 'explicit'] as const) {
      const item = await sealPicture(await prepare(PNG, loader, deps({ check: async () => nsfw })), {}, 'survivor');
      expect(item.nsfw).toBe(nsfw);
      expect(item.sha256).toBe(SHA); // the fingerprints stay: they are the evidence
      expect(item.blobId).toBeUndefined();
      expect(await caseStore.getBlob(item.id)).toBeNull();
      expect(await actions(item.id)).toEqual([['sealed', 'sha256 of file recorded']]);
    }
  });

  it('reads the kind: message from the threat page, screenshot for a PNG, image for anything else', async () => {
    expect((await sealPicture(await prepare(JPEG, loader, deps()), {}, 'survivor')).kind).toBe('image');
    const threat = await sealPicture(await prepare(PNG, loader, deps()), {}, 'threat');
    expect(threat).toMatchObject({ kind: 'message', source: 'threat' });
  });

  it('seals a link on its own, without fingerprints or picture', async () => {
    const item = await sealLink({ url: 'https://t.me/demo_dhaka_gossip/412', platform: 'telegram' }, 'survivor');
    expect(item).toMatchObject({ kind: 'link', nsfw: 'not_run', source: 'survivor' });
    expect(item.sha256).toBeUndefined();
    expect(item.blobId).toBeUndefined();
    expect(await actions(item.id)).toEqual([['sealed', 'link recorded']]);
  });
});

describe('the details form', () => {
  it('keeps only what was filled, trimmed', () => {
    expect(toContext({ url: '', platform: null, account: '  @name  ', firstSeen: '', caption: '  ' })).toEqual({ account: '@name' });
    expect(toContext({ url: '', platform: 'telegram', account: '', firstSeen: 'not a date', caption: 'x' })).toEqual({ platform: 'telegram', caption: 'x' });
  });

  it('accepts only web links', () => {
    expect(isLink('https://t.me/demo_dhaka_gossip/412')).toBe(true);
    expect(isLink('http://example.org/a')).toBe(true);
    for (const bad of ['facebook.com/fake.page.demo', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'https://', 'file:///x']) {
      expect(isLink(bad), bad).toBe(false);
    }
  });
});

describe('requestReceipt (FR-3.5)', () => {
  async function sealed() {
    return sealPicture(await prepare(PNG, loader, deps()), {}, 'survivor');
  }

  it('sends exactly { sha256 }, stores the receipt and appends custody `receipt_attached`', async () => {
    const item = await sealed();
    const { id } = item;
    const post = vi.fn(async () => ({ ok: true as const, status: 200, data: RECEIPT }));
    expect(await requestReceipt(item, post)).toEqual(RECEIPT);
    expect(post.mock.calls).toEqual([['/receipts', { sha256: SHA }]]);
    expect((await caseStore.listEvidence())[0].receipt).toEqual(RECEIPT);
    expect(await actions(id)).toEqual([['sealed', 'sha256 of file recorded'], ['receipt_attached', 'server time receipt']]);
    expect(await caseStore.verifyCustody()).toEqual({ ok: true });
  });

  it('keeps the receipt an item already has: no second request and no second custody entry', async () => {
    const item = await sealed();
    const { id } = item;
    const post = vi.fn(async () => ({ ok: true as const, status: 200, data: RECEIPT }));
    await requestReceipt(item, post);
    const stored = (await caseStore.listEvidence()).find((e) => e.id === id)!; // the item as a later visit reads it
    expect(await requestReceipt(stored, post)).toEqual(RECEIPT);
    expect(post).toHaveBeenCalledTimes(1);
    expect(await actions(id)).toEqual([['sealed', 'sha256 of file recorded'], ['receipt_attached', 'server time receipt']]);
  });

  it('changes nothing when the server refuses, fails, or answers something that is not a receipt for this hash', async () => {
    const item = await sealed();
    const { id } = item;
    const bad = [
      { ok: false as const, error: 'network' as const },
      { ok: false as const, status: 422, error: 'http' as const, data: { detail: 'x' } },
      { ok: true as const, status: 200, data: { ...RECEIPT, sha256: 'c'.repeat(64) } },
      { ok: true as const, status: 200, data: { ...RECEIPT, sig: 'short' } },
      { ok: true as const, status: 200, data: { ...RECEIPT, serverTime: 'not a time' } },
    ];
    for (const r of bad) await expect(requestReceipt(item, async () => r)).rejects.toBeInstanceOf(ReceiptError);
    expect((await caseStore.listEvidence())[0].receipt).toBeUndefined();
    expect(await actions(id)).toEqual([['sealed', 'sha256 of file recorded']]);
  });

  it('asks nothing for an item without a fingerprint (a link)', async () => {
    const link = await sealLink({ url: 'https://t.me/demo_dhaka_gossip/412' }, 'survivor');
    const post = vi.fn();
    await expect(requestReceipt(link, post)).rejects.toBeInstanceOf(ReceiptError);
    expect(post).not.toHaveBeenCalled();
  });

  it('goes through the one API client, which refuses anything but small JSON', async () => {
    const item = await sealed();
    const post = vi.spyOn(api, 'post');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(requestReceipt(item)).rejects.toBeInstanceOf(ReceiptError); // no network: { ok: false }
    expect(post.mock.calls).toEqual([['/receipts', { sha256: SHA }]]);
    expect(fetchSpy.mock.calls[0][1]?.body).toBe(JSON.stringify({ sha256: SHA })); // the body is that JSON text, and nothing else
  });
});
