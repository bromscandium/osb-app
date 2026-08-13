export const padDigits = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
] as const;

export type PadKey = (typeof padDigits)[number] | 'biometrics' | 'erase' | '';

export const PAD_ROWS: PadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export const bottomRow = (biometrics: boolean): PadKey[] => [
  biometrics ? 'biometrics' : '',
  '0',
  'erase',
];

export const MAX_PIN = 20;

export const pressed = (entered: string, key: PadKey): string => {
  if (key === 'erase') return entered.slice(0, -1);
  if (key === 'biometrics' || key === '') return entered;

  return entered.length >= MAX_PIN ? entered : `${entered}${key}`;
};

export const DOTS_SHOWN = 8;

export interface Dots {
  shown: number;
  filled: number;
  overflowed: boolean;
}

export const dotsFor = (entered: number, expected: number | null): Dots => {
  const wanted = expected ?? Math.max(entered, 1);
  const shown = Math.min(wanted, DOTS_SHOWN);

  return {
    shown,
    filled: Math.min(entered, shown),
    overflowed: wanted > DOTS_SHOWN || entered > shown,
  };
};

export const readyToSubmit = (
  entered: string,
  expected: number | null,
  minimum: number,
): boolean =>
  expected === null ? entered.length >= minimum : entered.length === expected;
