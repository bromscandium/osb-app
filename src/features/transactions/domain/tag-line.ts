const SEPARATOR = String.fromCharCode(31);

export const namesIn = (line: string | null | undefined): string[] =>
  (line ?? '')
    .split(SEPARATOR)
    .map((one) => one.trim())
    .filter((one) => one.length > 0);
