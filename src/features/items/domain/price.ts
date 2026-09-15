import { fromMicros, microsFromRaw, toMicros } from '@/lib/money';

export const priceOf = (typed: string): number | null => {
  const held = typed.trim().replace(',', '.');
  if (held.length === 0) return null;

  const amount = Number(held);

  return Number.isFinite(amount) && amount > 0 ? toMicros(amount) : null;
};

export const shownPrice = (amount: number | null): string =>
  amount === null ? '' : String(fromMicros(microsFromRaw(amount)));
