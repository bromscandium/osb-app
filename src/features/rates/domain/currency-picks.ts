import type { AssetKind } from './assets';

export const STARTER_CURRENCIES: Record<AssetKind, readonly string[]> = {
  fiat: ['USD', 'EUR', 'UAH'],
  crypto: ['BTC', 'SOL', 'ETH', 'USDT', 'USDC'],
  metal: ['XAU', 'XAG', 'XPT', 'XPD'],
};
export const FREQUENT_SHOWN = 5;
export const CURRENCY_PAGE = 20;

export const frequentCodes = (
  used: readonly string[],
  available: ReadonlySet<string>,
  kind: AssetKind,
): string[] =>
  (used.some((code) => available.has(code)) ? used : STARTER_CURRENCIES[kind])
    .filter((code) => available.has(code))
    .slice(0, FREQUENT_SHOWN);

export const nearEnd = (
  offset: number,
  frame: number,
  content: number,
): boolean => offset + frame >= content - frame / 2;
