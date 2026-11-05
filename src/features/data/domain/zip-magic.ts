const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04];

export const isZip = (bytes: Uint8Array): boolean =>
  ZIP_MAGIC.every((byte, at) => bytes[at] === byte);
