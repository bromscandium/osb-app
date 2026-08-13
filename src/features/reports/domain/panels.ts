import type { Micros } from '@/lib/money';

export interface Weighed {
  total: Micros;
}

export const widestOf = (entries: readonly Weighed[]): number =>
  Math.max(1, ...entries.map((entry) => Math.abs(Number(entry.total))));

export const shareOf = (entry: Weighed, widest: number): number =>
  Math.abs(Number(entry.total)) / widest;
