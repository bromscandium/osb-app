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

/**
 * A rate below zero is not corruption. Bluecoins writes one where a row was
 * entered against its own direction, and counts it as it stands; refusing it
 * turned a fifteen hryvnia expense into fifteen hryvnia of income. Only a rate
 * that would erase the amount is refused.
 */
const usable = (rate: number | null): number =>
  rate !== null && Number.isFinite(rate) && rate !== 0 ? rate : 1;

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
