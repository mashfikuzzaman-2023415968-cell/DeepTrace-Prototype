// On-device manipulation signals (spec 8.2, FR-4.1, 4.2; proposal 15). Weak hints from the file's bytes, never a
// verdict and never a score. Pure: bytes in, result out, so every rule is unit-tested (T-SIGNALS).
import type { SignalResult } from '@/core/contracts';

/** The part of a `SignalResult` the bytes decide (the page adds `ranAt` and `includeInPack`). */
export type Analysis = Pick<SignalResult, 'state' | 'band' | 'reasons'>;
type Reason = SignalResult['reasons'][number];

/** Below this estimated JPEG quality the file counts as re-saved (spec 8.2). */
export const RECOMPRESSED_BELOW = 85;

/** The file type from its first bytes (the name and the stated MIME can lie). */
export function sniff(b: Uint8Array): 'jpeg' | 'png' | 'webp' | 'gif' | null {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && at(1, 'PNG')) return 'png';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'webp';
  if (at(0, 'GIF8')) return 'gif';
  return null;
}

// libjpeg's standard luminance table (Annex K); quality is estimated from how the file's table is scaled against it.
const STD_LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const STD_SUM = STD_LUMA.reduce((a, v) => a + v, 0);

/** Walks the JPEG header segments: is there an EXIF block, and what quality does the luminance table suggest? */
export function jpegInfo(b: Uint8Array): { exif: boolean; quality: number | null } {
  let exif = false;
  let quality: number | null = null;
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const m = b[i + 1];
    if (m === 0xff) { i += 1; continue; } // fill byte
    if (m === 0xda || m === 0xd9) break; // image data starts: no more header segments
    const len = (b[i + 2] << 8) | b[i + 3];
    const seg = b.subarray(i + 4, i + 2 + len);
    if (m === 0xe1 && String.fromCharCode(...seg.subarray(0, 4)) === 'Exif') exif = true;
    if (m === 0xdb) {
      for (let p = 0; p < seg.length;) {
        const wide = seg[p] >> 4; // 0: 8-bit entries, 1: 16-bit entries
        const id = seg[p] & 0x0f;
        let sum = 0;
        for (let k = 0; k < 64; k++) sum += wide ? (seg[p + 1 + 2 * k] << 8) | seg[p + 2 + 2 * k] : seg[p + 1 + k];
        if (id === 0) {
          const s = (100 * sum) / STD_SUM; // libjpeg: scale = 5000/q below 50, 200 - 2q from 50
          quality = Math.round(Math.min(100, Math.max(1, s <= 100 ? (200 - s) / 2 : 5000 / s)));
        }
        p += 1 + 64 * (wide ? 2 : 1);
      }
    }
    i += 2 + len;
  }
  return { exif, quality };
}

/**
 * A C2PA manifest sits in a JUMBF box, so the file carries both ASCII labels. Requiring both keeps a chance 4-byte
 * match inside compressed image data from counting. The manifest itself is not read (FR-4.5 is roadmap).
 */
export function hasProvenanceMarker(b: Uint8Array): boolean {
  return has(b, 'jumb') && has(b, 'c2pa');
}

/** Does the ASCII label occur in the bytes? Searched in place, without turning the whole file into a string. */
function has(b: Uint8Array, label: string): boolean {
  const c = [...label].map((x) => x.charCodeAt(0));
  for (let i = b.indexOf(c[0]); i !== -1; i = b.indexOf(c[0], i + 1)) if (c.every((v, k) => b[i + k] === v)) return true;
  return false;
}

/** The only reasons that count toward the band (spec 8.2). */
const COUNTED: Reason['key'][] = ['exif_stripped', 'recompressed'];

/**
 * The signal for one file. `decodable` comes from the browser (createImageBitmap): a file it cannot draw is
 * `cannot_assess`. Only two JPEG reasons count toward the band; the provenance reason is shown but never counted.
 */
export function analyse(b: Uint8Array, decodable: boolean): Analysis {
  const format = sniff(b);
  if (!format || !decodable) return { state: 'cannot_assess', band: null, reasons: [{ key: 'unsupported_format' }] };
  const reasons: Reason[] = [];
  if (format === 'jpeg') {
    const { exif, quality } = jpegInfo(b);
    reasons.push({ key: exif ? 'exif_present' : 'exif_stripped' });
    if (quality !== null && quality < RECOMPRESSED_BELOW) reasons.push({ key: 'recompressed', detail: String(quality) });
  }
  reasons.push({ key: hasProvenanceMarker(b) ? 'provenance_marker_found' : 'no_provenance_marker' });
  const count = reasons.filter((r) => COUNTED.includes(r.key)).length;
  if (count === 0) return { state: 'no_indicators', band: null, reasons };
  return { state: 'indicators_found', band: count === 1 ? 'low' : 'medium', reasons };
}
