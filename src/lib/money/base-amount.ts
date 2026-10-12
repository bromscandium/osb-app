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

export interface FeeAmount {
  fee?: number | null;
  feeCurrency?: string | null;
  feeFxRate?: number | null;
}

export const feeInBase = (row: FeeAmount, base: string): Micros => {
  if (row.fee == null || row.fee === 0) return microsFromRaw(0);

  return baseAmount(
    {
      amount: Math.abs(row.fee),
      currency: row.feeCurrency ?? base,
      fxRate: row.feeFxRate ?? 1,
    },
    base,
  );
};

export const totalInBase = (
  rows: readonly ConvertibleAmount[],
  base: string,
): Micros =>
  microsFromRaw(
    rows.reduce((sum, row) => sum + Number(baseAmount(row, base)), 0),
  );
