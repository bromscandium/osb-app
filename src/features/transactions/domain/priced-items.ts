import type { Micros } from '@/lib/money';

export const NO_PRICE = '—';

export interface BoughtItem {
  name: string;
  amount: number | null;
}

export const pricedItems = (
  lines: readonly BoughtItem[],
  whole: Micros,
): BoughtItem[] => {
  if (lines.length === 1) {
    const only = lines[0];

    return only ? [{ ...only, amount: only.amount ?? Math.abs(whole) }] : [];
  }

  return [...lines].sort((a, b) => {
    if (a.amount === null && b.amount === null) return 0;
    if (a.amount === null) return 1;
    if (b.amount === null) return -1;

    return Math.abs(b.amount) - Math.abs(a.amount);
  });
};
