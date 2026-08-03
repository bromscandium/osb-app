export const MICROS_PER_UNIT = 1_000_000;

declare const microsBrand: unique symbol;

export type Micros = number & { readonly [microsBrand]: true };

export const toMicros = (value: number): Micros =>
  Math.round(value * MICROS_PER_UNIT) as Micros;

export const fromMicros = (value: Micros): number => value / MICROS_PER_UNIT;

export const microsFromRaw = (value: number): Micros => value as Micros;

export const addMicros = (a: Micros, b: Micros): Micros => (a + b) as Micros;

export const negateMicros = (value: Micros): Micros =>
  (0 - (value as number)) as Micros;

export const sumMicros = (values: readonly Micros[]): Micros =>
  values.reduce<Micros>(addMicros, 0 as Micros);

export const convertMicros = (value: Micros, rate: number): Micros =>
  Math.round(value * rate) as Micros;

export const isZero = (value: Micros): boolean => value === 0;
