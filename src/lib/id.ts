const HEX = Array.from({ length: 256 }, (_, index) =>
  index.toString(16).padStart(2, '0'),
);

const randomBytes = (length: number): Uint8Array => {
  const bytes = new Uint8Array(length);
  const source: Crypto | undefined = globalThis.crypto;

  if (source?.getRandomValues) {
    source.getRandomValues(bytes);
    return bytes;
  }

  for (let index = 0; index < length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }

  return bytes;
};

/**
 * Hermes provides neither `crypto.randomUUID` nor, on some versions,
 * `getRandomValues`, so calling the global directly crashes on device while
 * working in Node and in tests. This builds a v4 id from whatever entropy is
 * available, with no native dependency — which matters because the CLI scripts
 * import the schema and must not pull React Native in with it.
 */
export const newId = (): string => {
  const bytes = randomBytes(16);

  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => HEX[byte] ?? '00');

  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
};
