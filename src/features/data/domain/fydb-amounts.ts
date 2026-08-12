export interface FydbAmount {
  /** Micro-units in the backup's base currency, which is what Bluecoins stores. */
  amount: number;
  /** The currency the transaction actually happened in. */
  currency: string | null;
  /** Base currency multiplied by this gives the original currency. */
  conversionRate: number | null;
}

export interface ImportedAmount {
  amount: number;
  currency: string;
  fxRate: number;
}

const usable = (rate: number | null): number =>
  rate !== null && Number.isFinite(rate) && rate > 0 ? rate : 1;

/**
 * Bluecoins keeps every amount in the base currency and remembers the rate to
 * whatever currency the money was actually spent in. We keep the opposite: the
 * amount as it was spent, and the rate back to the base. Reading one as the
 * other swaps the two numbers, which is what made a 710 hryvnia shop read as
 * seven hundred euro.
 */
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

/**
 * Bluecoins writes a transfer twice, once on each side, and each row names the
 * other account. Keeping both counts the movement twice on both accounts. The
 * side the money left is the one worth keeping — it already says where it went.
 */
export const isMirroredTransfer = (type: string, amount: number): boolean =>
  type === 'transfer' && amount > 0;
