import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

// Tests only. Under jsdom the global ArrayBuffer is jsdom's, and Node 20's Web Crypto (our pinned laptops) rejects a raw
// ArrayBuffer from that realm ("not instance of ArrayBuffer") while accepting any typed-array view. Node 22 accepts both.
// So every raw ArrayBuffer argument is wrapped in a view; the bytes are the same, nothing is copied.
const isRawBuffer = (x: unknown) => Object.prototype.toString.call(x) === '[object ArrayBuffer]';
const proto = Object.getPrototypeOf(globalThis.crypto.subtle) as Record<string, unknown>;
for (const name of ['digest', 'encrypt', 'decrypt', 'sign', 'verify', 'importKey']) {
  const original = proto[name] as (...a: unknown[]) => unknown;
  proto[name] = function (this: SubtleCrypto, ...args: unknown[]) {
    return original.apply(this, args.map((a) => (isRawBuffer(a) ? new Uint8Array(a as ArrayBuffer) : a)));
  };
}
