export const rateDirections = ['fromBase', 'toBase'] as const;
export type RateDirection = (typeof rateDirections)[number];

export const shownRate = (rate: number, direction: RateDirection): number =>
  direction === 'fromBase' ? rate : 1 / rate;
