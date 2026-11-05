import { toMicros } from '@/lib/money';

export const pricedAt = (
  prices: readonly string[],
  at: number,
  typed: string,
): string[] => {
  const held = [...prices];

  while (held.length <= at) held.push('');
  held[at] = typed;

  return held;
};

export const priceDropped = (prices: readonly string[], at: number): string[] =>
  prices.filter((_, index) => index !== at);

export const pricesAsMicros = (prices: readonly string[]): (number | null)[] =>
  prices.map((typed) => {
    const held = typed.trim().replace(',', '.');
    if (held.length === 0) return null;

    const amount = Number(held);

    return Number.isFinite(amount) && amount > 0 ? toMicros(amount) : null;
  });

export const pricesReshaped = (
  prices: readonly string[],
  at: number,
  count: number,
): string[] => {
  const held = [...prices];

  while (held.length <= at) held.push('');

  const grown = Array.from({ length: count }, (_, index) =>
    index === 0 ? (held[at] ?? '') : '',
  );

  return [...held.slice(0, at), ...grown, ...held.slice(at + 1)];
};

export const showsPrices = (held: readonly string[], typing: string): boolean =>
  held.length + (typing.trim().length > 0 ? 1 : 0) > 1;
