import { microsFromRaw, type Micros } from '@/lib/money';

export interface ConvertibleAmount {
  amount: number;
  currency: string;
  fxRate: number;
}

export const isBaseCurrency = (
  row: Pick<ConvertibleAmount, 'currency'>,
  base: string,
): boolean => row.currency.toUpperCase() === base.toUpperCase();

export const baseAmount = (row: ConvertibleAmount, base: string): Micros => {
  if (isBaseCurrency(row, base)) return microsFromRaw(row.amount);

  const rate = Number.isFinite(row.fxRate) && row.fxRate !== 0 ? row.fxRate : 1;

  return microsFromRaw(Math.round(row.amount * rate));
};

export const totalInBase = (
  rows: readonly ConvertibleAmount[],
  base: string,
): Micros =>
  microsFromRaw(
    rows.reduce((sum, row) => sum + Number(baseAmount(row, base)), 0),
  );
