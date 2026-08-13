import type { Micros } from '@/lib/money';

export interface Weighed {
  total: Micros;
}

export const widestOf = (entries: readonly Weighed[]): number =>
  entries.reduce(
    (widest, entry) => Math.max(widest, Math.abs(Number(entry.total))),
    1,
  );

export const shareOf = (entry: Weighed, widest: number): number =>
  Math.abs(Number(entry.total)) / widest;
