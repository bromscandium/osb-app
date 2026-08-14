import { describe, expect, it } from 'bun:test';

import { fromBase64, toBase64 } from '@/lib/secrets/cipher';

const bytes = (...values: number[]) => Uint8Array.from(values);

describe('base64 written without the platform', () => {
  it('agrees with the platform on every remainder', () => {
    for (let length = 0; length < 130; length += 1) {
      const source = Uint8Array.from(
        { length },
        (_, index) => (index * 7) % 256,
      );
      const ours = toBase64(source);

      expect(ours).toBe(Buffer.from(source).toString('base64'));
      expect([...fromBase64(ours)]).toEqual([...source]);
    }
  });

  it('pads the way base64 pads', () => {
    expect(toBase64(bytes(77))).toBe('TQ==');
    expect(toBase64(bytes(77, 97))).toBe('TWE=');
    expect(toBase64(bytes(77, 97, 110))).toBe('TWFu');
  });

  it('reads back what it wrote for every byte value', () => {
    const all = Uint8Array.from({ length: 256 }, (_, index) => index);

    expect([...fromBase64(toBase64(all))]).toEqual([...all]);
  });

  it('carries a megabyte without complaint', () => {
    const big = new Uint8Array(1024 * 1024);
    for (let index = 0; index < big.length; index += 733)
      big[index] = index % 251;

    expect(fromBase64(toBase64(big)).length).toBe(big.length);
  });

  it('refuses a character that is not base64', () => {
    expect(() => fromBase64('TWFu!!')).toThrow();
  });

  it('ignores the padding and any line breaks', () => {
    expect([...fromBase64('TWFu\n')]).toEqual([77, 97, 110]);
  });
});
