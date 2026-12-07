// T-CRYPTO (spec 9.1) and the SHA-256 vector of Appendix E.
import { describe, expect, it } from 'vitest';
import { deriveKey, newSalt, open, openJson, PBKDF2_ITERATIONS, sealJson, sha256Hex } from './index';

describe('crypto', () => {
  it('SHA-256 of "abc" matches the Appendix E vector', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('uses 210,000 PBKDF2 iterations (spec 3.1)', () => {
    expect(PBKDF2_ITERATIONS).toBe(210_000);
  });

  it('round-trips with the right PIN, fails with a wrong one, and never stores plaintext', async () => {
    const salt = newSalt();
    const key = await deriveKey('2468', salt);
    const secret = { note: 'fictional demo note' };
    const a = await sealJson(key, secret);
    const b = await sealJson(key, secret);

    expect(await openJson(key, a.iv, a.ct)).toEqual(secret);
    expect(new TextDecoder().decode(a.ct)).not.toContain('fictional');     // ciphertext differs from plaintext
    expect(a.iv).toHaveLength(12);
    expect(Array.from(a.iv)).not.toEqual(Array.from(b.iv));                 // fresh IV every time

    const wrong = await deriveKey('1357', salt);
    await expect(open(wrong, a.iv, a.ct)).rejects.toThrow();               // wrong PIN: nothing comes out
  });
});
