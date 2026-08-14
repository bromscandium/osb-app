import { microsFromRaw, type Micros } from '@/lib/money';
import { minorUnits } from './iso4217';

const MICRO_EXPONENT = 6;

export const fromMinorUnits = (value: number, currency: string): Micros =>
  microsFromRaw(
    Math.round(value * 10 ** (MICRO_EXPONENT - minorUnits(currency))),
  );
