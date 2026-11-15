export const STARTER_CURRENCIES = [
  'USD',
  'EUR',
  'UAH',
  'BTC',
  'ETH',
  'USDT',
  'XAU',
  'XAG',
] as const;
export const FREQUENT_SHOWN = 5;
export const CURRENCY_PAGE = 20;

export const frequentCodes = (
  used: readonly string[],
  available: ReadonlySet<string>,
): string[] =>
  (used.some((code) => available.has(code)) ? used : STARTER_CURRENCIES)
    .filter((code) => available.has(code))
    .slice(0, FREQUENT_SHOWN);

export const nearEnd = (
  offset: number,
  frame: number,
  content: number,
): boolean => offset + frame >= content - frame / 2;
