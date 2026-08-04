const cache = new Map<string, string | null>();

export const currencyName = (code: string, locale: string): string | null => {
  const key = `${locale}:${code}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  let resolved: string | null = null;

  try {
    const display = new Intl.DisplayNames([locale], { type: 'currency' });
    const name = display.of(code);
    resolved = name && name !== code ? name : null;
  } catch {
    resolved = null;
  }

  cache.set(key, resolved);

  return resolved;
};
