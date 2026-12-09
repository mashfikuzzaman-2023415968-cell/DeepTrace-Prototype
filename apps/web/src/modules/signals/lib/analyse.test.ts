// T-SIGNALS (spec 8.2): the three states, the two counted JPEG reasons, and the provenance reason that never counts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyse, jpegInfo } from './analyse';

const fixture = (name: string) => new Uint8Array(readFileSync(join(__dirname, '../__fixtures__', name)));
const seedPng = () => new Uint8Array(readFileSync(join(__dirname, '../../../core/demo/img/s1-screenshot.png')));
const keys = (r: ReturnType<typeof analyse>) => r.reasons.map((x) => x.key);

describe('T-SIGNALS', () => {
  it('a re-saved JPEG without camera data: both reasons count, band medium', () => {
    expect(jpegInfo(fixture('stripped-q60.jpg'))).toEqual({ exif: false, quality: 60 });
    const r = analyse(fixture('stripped-q60.jpg'), true);
    expect(r).toMatchObject({ state: 'indicators_found', band: 'medium' });
    expect(keys(r)).toEqual(['exif_stripped', 'recompressed', 'no_provenance_marker']);
  });

  it('a high-quality JPEG with camera data: no indicators', () => {
    expect(jpegInfo(fixture('exif-q92.jpg'))).toEqual({ exif: true, quality: 92 });
    const r = analyse(fixture('exif-q92.jpg'), true);
    expect(r).toMatchObject({ state: 'no_indicators', band: null });
    expect(keys(r)).toEqual(['exif_present', 'no_provenance_marker']);
  });

  it('the S1 seed screenshot (PNG) is no_indicators, so demo beat 4 is deterministic', () => {
    expect(analyse(seedPng(), true)).toMatchObject({ state: 'no_indicators', band: null });
  });

  it('a provenance marker is shown but never counted toward the band', () => {
    const png = seedPng();
    const marked = new Uint8Array([...png, ...new TextEncoder().encode('jumbc2pa')]);
    const r = analyse(marked, true);
    expect(r.state).toBe('no_indicators');
    expect(keys(r)).toContain('provenance_marker_found');
    // one label alone is not a marker (a chance match in compressed data)
    expect(keys(analyse(new Uint8Array([...png, ...new TextEncoder().encode('c2pa')]), true))).toContain('no_provenance_marker');
  });

  it('unknown bytes or a file the browser cannot draw: cannot_assess, no band', () => {
    expect(analyse(new TextEncoder().encode('not a picture'), true)).toEqual({ state: 'cannot_assess', band: null, reasons: [{ key: 'unsupported_format' }] });
    expect(analyse(fixture('exif-q92.jpg'), false).state).toBe('cannot_assess');
  });

  it('never produces a score or percentage', () => {
    for (const f of ['stripped-q60.jpg', 'exif-q92.jpg']) expect(JSON.stringify(analyse(fixture(f), true))).not.toMatch(/%|score|confidence/);
  });
});
