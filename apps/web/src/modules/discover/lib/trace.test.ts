// T-TRACE (client): links are parsed safely, a found picture's "forwarded from" is followed back, a miss is not.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/core/api';
import { parseLinks, trace, type TraceResult } from './trace';

afterEach(() => vi.restoreAllMocks());

describe('T-TRACE', () => {
  it('keeps https links only, once each', () => {
    expect(parseLinks('https://t.me/abcd/1\nhttp://x.org/a  https://t.me/abcd/1 nonsense https://example.org/p')).toEqual(['https://t.me/abcd/1', 'https://example.org/p']);
  });

  it('follows "forwarded from" back while the picture is found, and stops at a miss', async () => {
    const answers: Record<string, Partial<TraceResult>> = {
      'https://t.me/third/3': { status: 'likely_same', forwardedFrom: 'https://t.me/second/2' },
      'https://t.me/second/2': { status: 'likely_same', forwardedFrom: 'https://t.me/first/1' },
      'https://t.me/first/1': { status: 'no_match', forwardedFrom: 'https://t.me/zero/0' },
    };
    vi.spyOn(api, 'post').mockImplementation(async (_p, body) => {
      const url = (body as { url: string }).url;
      return { ok: true, status: 200, data: { url, platform: 'telegram', pictures: 1, simulated: false, status: 'unreachable', ...answers[url] } };
    });
    const seen: string[] = [];
    const out = await trace(['https://t.me/third/3'], { phash: '0'.repeat(16) }, (r) => seen.push(r.url));
    expect(seen).toEqual(['https://t.me/third/3', 'https://t.me/second/2', 'https://t.me/first/1']);
    expect(out.map((r) => r.hop)).toEqual([0, 1, 2]);
  });
});
