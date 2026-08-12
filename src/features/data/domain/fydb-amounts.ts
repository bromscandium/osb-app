export interface FydbAmount {
  amount: number;
  currency: string | null;
  conversionRate: number | null;
}

export interface ImportedAmount {
  amount: number;
  currency: string;
  fxRate: number;
}

const usable = (rate: number | null): number =>
  rate !== null && Number.isFinite(rate) && rate !== 0 ? rate : 1;

export const importedAmount = (
  row: FydbAmount,
  baseCurrency: string,
): ImportedAmount => {
  const rate = usable(row.conversionRate);
  const currency = row.currency ?? baseCurrency;

  if (currency.toUpperCase() === baseCurrency.toUpperCase() || rate === 1) {
    return { amount: Math.round(row.amount), currency, fxRate: 1 };
  }

  return {
    amount: Math.round(row.amount * rate),
    currency,
    fxRate: 1 / rate,
  };
};
