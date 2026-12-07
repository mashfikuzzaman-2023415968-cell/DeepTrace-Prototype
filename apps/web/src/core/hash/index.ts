/**
 * Fingerprints computed on the phone (spec 4.2, FR-3.1): SHA-256 for exact identity and a 64-bit DCT pHash for
 * "likely the same image". Our own ~60 lines, so every step can be explained to the jury; no pixel leaves the device.
 *
 * pHash, exactly as specified: draw to 32x32, luma = 0.299R + 0.587G + 0.114B, 2-D DCT-II, keep the top-left 8x8
 * (the lowest frequencies, which survive re-encoding and resizing), bit = coefficient above the median of the 63
 * non-DC values, row-major, first bit most significant, 16 lowercase hex characters.
 */
export { sha256Hex } from '../crypto';
export { HAMMING_LIKELY, HAMMING_POSSIBLE } from './constants';

const N = 32; // sample grid
const K = 8;  // kept frequencies per axis

// COS[k][n] = cos(pi * (2n + 1) * k / 2N): the DCT-II basis, computed once.
const COS = Array.from({ length: K }, (_, k) => Array.from({ length: N }, (_, n) => Math.cos((Math.PI * (2 * n + 1) * k) / (2 * N))));

/**
 * The pHash of a 32x32 luma grid (row-major, 1024 values). Pure, so it is tested without a canvas.
 * Unnormalised DCT-II: scaling is fixed per coefficient, so the same picture always gives the same bits.
 */
export function phashFromLuma(luma: ArrayLike<number>): string {
  if (luma.length !== N * N) throw new Error('phash needs 32x32 luma values');
  const coef: number[] = [];
  for (let v = 0; v < K; v++) {        // row = vertical frequency
    for (let u = 0; u < K; u++) {      // column = horizontal frequency
      let s = 0;
      for (let y = 0; y < N; y++) {
        const cy = COS[v][y];
        for (let x = 0; x < N; x++) s += luma[y * N + x] * COS[u][x] * cy;
      }
      coef.push(s);
    }
  }
  const rest = coef.slice(1).sort((a, b) => a - b); // the DC term (overall brightness) is left out of the median
  const median = (rest[31] + rest[32]) / 2;          // 63 values: the middle one, written as an average for clarity
  let bits = 0n;
  for (const c of coef) bits = (bits << 1n) | (c > median ? 1n : 0n); // first coefficient = most significant bit
  return bits.toString(16).padStart(16, '0');
}

/** The pHash of a decoded picture (ImageBitmap, <img>, canvas). Browser only: it needs a canvas. */
export function phash(img: CanvasImageSource): string {
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N });
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error('no 2d canvas'); // fail closed: the caller seals nothing and says so
  ctx.fillStyle = '#ffffff'; // transparent areas count as white, the same on every device
  ctx.fillRect(0, 0, N, N);
  ctx.drawImage(img, 0, 0, N, N);
  const rgba = ctx.getImageData(0, 0, N, N).data;
  const luma = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) luma[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return phashFromLuma(luma);
}

/** Number of differing bits between two pHashes, 0 to 64. */
export function hamming(a: string, b: string): number {
  if (!/^[0-9a-f]{16}$/.test(a) || !/^[0-9a-f]{16}$/.test(b)) throw new Error('hamming needs two 16-hex pHashes');
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}
