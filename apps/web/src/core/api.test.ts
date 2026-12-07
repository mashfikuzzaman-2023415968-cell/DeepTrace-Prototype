// api.ts (spec 8.0): refuses a Blob and every other binary body, refuses over 64 KB, never throws on network trouble.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, MAX_BODY } from './api';

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('api', () => {
  it.each([
    ['Blob', new Blob(['x'])],
    ['File', new File(['x'], 'p.png', { type: 'image/png' })],
    ['ArrayBuffer', new ArrayBuffer(4)],
    ['Uint8Array', new Uint8Array(4)],
    ['FormData', new FormData()],
    ['nested Blob', { sha256: 'a', image: new Blob(['x']) }],
    ['data:image string', { note: 'data:image/png;base64,AAAA' }],
  ])('refuses a %s body and sends nothing', async (_name, body) => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await expect(api.post('/receipts', body)).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuses a body over 64 KB', async () => {
    vi.stubGlobal('fetch', vi.fn());
    await expect(api.post('/x', { pad: 'a'.repeat(MAX_BODY) })).rejects.toThrow(/64 KB/);
  });

  it('sends JSON with the JSON content type and returns the data', async () => {
    const fetchSpy = vi.fn(async () => json(200, { ok: true, version: '0.1.0' }));
    vi.stubGlobal('fetch', fetchSpy);
    expect(await api.post('/receipts', { sha256: 'a' })).toEqual({ ok: true, status: 200, data: { ok: true, version: '0.1.0' } });
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/receipts');
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('a 204 and an HTTP error are results, not exceptions', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
    expect(await api.del('/monitoring/watch/w1')).toEqual({ ok: true, status: 204, data: undefined });
    vi.stubGlobal('fetch', vi.fn(async () => json(404, { detail: 'unknown' })));
    expect(await api.get('/x')).toMatchObject({ ok: false, status: 404, error: 'http' });
  });

  it('a network failure returns {ok:false}', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(await api.get('/health')).toEqual({ ok: false, error: 'network' });
  });

  it('gives up after 8 s with {ok:false, error:timeout}', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_u: string, init: RequestInit) => new Promise((_r, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    })));
    const pending = api.get('/health');
    await vi.advanceTimersByTimeAsync(8_000);
    expect(await pending).toEqual({ ok: false, error: 'timeout' });
  });
});
