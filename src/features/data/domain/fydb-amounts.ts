export interface FydbAmount {
  amount: number;
  currency: string | null;
  conversionRate: number | null;
  accountRate?: number | null;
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

  if (currency.toUpperCase() === baseCurrency.toUpperCase()) {
    return { amount: Math.round(row.amount), currency, fxRate: 1 };
  }

  if (rate === 1) {
    const accountRate = usable(row.accountRate ?? null);

    return {
      amount: Math.round(row.amount),
      currency,
      fxRate: 1 / accountRate,
    };
  }

  return {
    amount: Math.round(row.amount * rate),
    currency,
    fxRate: 1 / rate,
  };
};
